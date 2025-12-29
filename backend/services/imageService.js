const cloudinary = require('cloudinary').v2;
const https = require('https');

// Configure Cloudinary - values will be loaded from environment
// This is safe even if env vars aren't set yet; cloudinary will handle it
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME || '',
  api_key: process.env.CLOUDINARY_API_KEY || '',
  api_secret: process.env.CLOUDINARY_API_SECRET || ''
});

class ImageService {
  /**
   * Upload image buffer to Cloudinary
   */
  async uploadImageToCloudinary(buffer, productId) {
    // Validate buffer first
    if (!buffer || buffer.length === 0) {
      throw new Error('Invalid image file: Buffer is empty');
    }

    return new Promise((resolve, reject) => {
      // Detect SVG content and upload as image/svg to Cloudinary so it is served as an image (not raw)
      let isSvg = false;
      try {
        const text = buffer.toString('utf8').trim().slice(0, 200);
        if (/^<\?xml/.test(text) || /<svg[\s>]/i.test(text)) {
          isSvg = true;
        }
      } catch (e) {
        // ignore - leave isSvg false
      }

      const uploadOptions = {
        resource_type: isSvg ? 'image' : 'auto',
        public_id: `bonsai_products/${productId}_${Date.now()}`,
        quality: 'auto',
        flags: 'progressive'
      };
      if (isSvg) uploadOptions.format = 'svg';

      const uploadStream = cloudinary.uploader.upload_stream(uploadOptions,
        (error, result) => {
          if (error) {
            // Enhance error message for common Cloudinary issues
            if (error.message && error.message.includes('Invalid extension')) {
              reject(new Error(`Image format issue: ${error.message}. Make sure the uploaded file is a valid image format (JPG, PNG, SVG, WebP, or GIF).`));
            } else {
              reject(error);
            }
          } else {
            resolve({
              url: result.secure_url,
              publicId: result.public_id,
              thumbnail: cloudinary.url(result.public_id, {
                width: 300,
                height: 300,
                crop: 'fill',
                quality: 'auto'
              })
            });
          }
        }
      );
      uploadStream.end(buffer);
    });
  }

  /**
   * Upload an SVG file buffer to Cloudinary as an image (SVG) asset.
   * Keeps the file as SVG and stores it under bonsai_logo namespace for easy management.
   */
  async uploadSvgToCloudinary(buffer, tagName = 'navbar') {
    if (!buffer || buffer.length === 0) {
      throw new Error('Invalid SVG file: Buffer is empty');
    }

    // Ensure buffer contains SVG markup
    let text = '';
    try {
      text = buffer.toString('utf8').trim().slice(0, 200);
      if (!/^<\?xml/.test(text) && !/<svg[\s>]/i.test(text)) {
        throw new Error('Buffer does not contain valid SVG markup');
      }
    } catch (err) {
      throw new Error('Invalid SVG file');
    }

    return new Promise((resolve, reject) => {
      const uploadOptions = {
        resource_type: 'image',
        public_id: `bonsai_logo/${tagName}_${Date.now()}`,
        format: 'svg',
        quality: 'auto',
        flags: 'preserve_transparency'
      };

      const uploadStream = cloudinary.uploader.upload_stream(uploadOptions, (error, result) => {
        if (error) {
          reject(error);
        } else {
          resolve({
            url: result.secure_url,
            publicId: result.public_id
          });
        }
      });

      uploadStream.end(buffer);
    });
  }

  /**
   * Validate if URL points to accessible image
   */
  async validateImageURL(url) {
    try {
      if (!url || !url.match(/^https?:\/\/.+/)) {
        return { isValid: false, error: 'Invalid URL format' };
      }

      return new Promise((resolve) => {
        https.head(url, (res) => {
          if (res.statusCode === 200) {
            const contentType = res.headers['content-type'];
            if (contentType && contentType.startsWith('image/')) {
              const contentLength = res.headers['content-length'];
              const size = parseInt(contentLength) || 0;

              if (size < 51200) {
                resolve({ isValid: false, error: 'Image too small (minimum 50KB)' });
              } else if (size > 5242880) {
                resolve({ isValid: false, error: 'Image too large (maximum 5MB)' });
              } else {
                resolve({ isValid: true, size });
              }
            } else {
              resolve({ isValid: false, error: 'URL does not point to image' });
            }
          } else {
            resolve({ isValid: false, error: `HTTP ${res.statusCode}` });
          }
        }).on('error', () => {
          resolve({ isValid: false, error: 'Cannot access URL' });
        });
      });
    } catch (error) {
      return { isValid: false, error: error.message };
    }
  }

  /**
   * Delete image from Cloudinary
   */
  async deleteImageFromCloudinary(publicId) {
    try {
      if (!publicId) return { success: true };
      // Try deleting as an image first (most assets used in UI are uploaded as images)
      try {
        const result = await cloudinary.uploader.destroy(publicId, { resource_type: 'image' });
        if (result && result.result === 'ok') return { success: true };
      } catch (err) {
        // Log but continue to attempt other resource types
        console.warn('Cloudinary image delete attempt failed (will try raw):', err && err.message);
      }

      // Some assets may have been uploaded as raw (older uploads). Try deleting as raw.
      try {
        const rawResult = await cloudinary.uploader.destroy(publicId, { resource_type: 'raw' });
        if (rawResult && rawResult.result === 'ok') return { success: true };
      } catch (err) {
        console.warn('Cloudinary raw delete attempt failed:', err && err.message);
      }

      // If we reach here, it wasn't deleted
      return { success: false };
    } catch (error) {
      console.error('Cloudinary delete failed:', error);
      return { success: false };
    }
  }

  /**
   * Upload video buffer to Cloudinary
   */
  async uploadVideoToCloudinary(buffer, contentId) {
    if (!buffer || buffer.length === 0) {
      throw new Error('Invalid video file: Buffer is empty');
    }

    return new Promise((resolve, reject) => {
      const uploadStream = cloudinary.uploader.upload_stream(
        {
          resource_type: 'video',
          public_id: `bonsai_content/hero_${contentId}_${Date.now()}`,
          quality: 'auto',
          fetch_format: 'auto',
          flags: 'progressive',
          eager: [
            {
              format: 'jpg',
              width: 600,
              height: 400,
              crop: 'fill',
              quality: 'auto'
            }
          ]
        },
        (error, result) => {
          if (error) {
            console.error('Video upload error:', error);
            reject(new Error(`Video upload failed: ${error.message}`));
          } else {
            const thumbnailUrl = cloudinary.url(result.public_id, {
              format: 'jpg',
              width: 600,
              height: 400,
              crop: 'fill',
              quality: 'auto'
            });

            resolve({
              url: result.secure_url,
              publicId: result.public_id,
              thumbnail: thumbnailUrl,
              duration: result.duration || 0,
              format: result.format || 'mp4',
              fileSize: result.bytes || 0
            });
          }
        }
      );
      uploadStream.end(buffer);
    });
  }
}

module.exports = new ImageService();

