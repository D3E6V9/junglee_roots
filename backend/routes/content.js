const express = require('express');
const router = express.Router();
const multer = require('multer');
const adminAuth = require('../middleware/adminAuth');
const Content = require('../models/mongodb/Content');
const imageService = require('../services/imageService');
// sanitize SVG uploads on the server to remove scripts and event attributes
const { sanitizeSvg } = require('../utils/svgSanitizer');

// Configure multer for video uploads
const videoUpload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 100 * 1024 * 1024 // 100MB for videos
  },
  fileFilter: (req, file, cb) => {
    const allowedMimes = ['video/mp4', 'video/webm', 'video/ogg'];
    if (allowedMimes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error(`Invalid file type. Allowed types: ${allowedMimes.join(', ')}`));
    }
  }
});

// Helper to get Socket.io instance from app
const getIO = (req) => {
  return req.app.get('io');
};

// Helper to emit Socket.io events
const emitContentEvent = (req, event, data) => {
  const io = getIO(req);
  if (io) {
    io.emit(event, data);
  }
};

// Get all content items
router.get('/', adminAuth, async (req, res) => {
  try {
    const contentList = await Content.find().sort({ createdAt: -1 });
    res.json(contentList);
  } catch (error) {
    console.error('Error fetching content list:', error);
    res.status(500).json({ error: 'Failed to fetch content' });
  }
});

// Get content by type (public endpoint for Home page)
router.get('/type/:contentType', async (req, res) => {
  try {
    const { contentType } = req.params;

    // Validate contentType
    const validTypes = ['hero-video', 'banner', 'hero-overlay'];
    if (!validTypes.includes(contentType)) {
      return res.status(400).json({ error: 'Invalid content type' });
    }

    // Get published content of specified type
    const content = await Content.findOne({
      contentType,
      status: 'published'
    }).sort({ createdAt: -1 });

    if (!content) {
      return res.status(404).json({ error: 'No published content found for this type' });
    }

    res.json(content);
  } catch (error) {
    console.error('Error fetching content by type:', error);
    res.status(500).json({ error: 'Failed to fetch content' });
  }
});

// Get single content item detail
router.get('/:id([0-9a-fA-F]{24})', adminAuth, async (req, res) => {
  try {
    const { id } = req.params;

    // Validate MongoDB ObjectId
    if (!id.match(/^[0-9a-fA-F]{24}$/)) {
      return res.status(400).json({ error: 'Invalid content ID' });
    }

    const content = await Content.findById(id);

    if (!content) {
      return res.status(404).json({ error: 'Content not found' });
    }

    res.json(content);
  } catch (error) {
    console.error('Error fetching content detail:', error);
    res.status(500).json({ error: 'Failed to fetch content' });
  }
});

// Create new content item
router.post('/', adminAuth, async (req, res) => {
  try {
    const {
      contentType = 'hero-video',
      overlay,
      playback,
      status = 'draft'
    } = req.body;

    // Validate required fields
    if (!contentType) {
      return res.status(400).json({ error: 'Content type is required' });
    }

    const validTypes = ['hero-video', 'banner', 'hero-overlay'];
    if (!validTypes.includes(contentType)) {
      return res.status(400).json({ error: 'Invalid content type' });
    }

    // Validate status
    const validStatuses = ['draft', 'published', 'archived'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ error: 'Invalid status' });
    }

    // Create new content with placeholder video (will be uploaded separately)
    const newContent = new Content({
      contentType,
      status,
      overlay: overlay || {},
      playback: playback || {},
      video: {
        cloudinaryUrl: '',
        cloudinaryPublicId: '',
        thumbnail: ''
      }
    });

    const savedContent = await newContent.save();

    console.log(`Content created: ${savedContent._id} (${contentType})`);

    // Emit Socket.io event
    emitContentEvent(req, 'contentCreated', {
      _id: savedContent._id,
      contentType: savedContent.contentType,
      status: savedContent.status,
      createdAt: savedContent.createdAt
    });

    res.status(201).json(savedContent);
  } catch (error) {
    console.error('Error creating content:', error);
    res.status(500).json({ error: 'Failed to create content' });
  }
});

// Upload video to content item
router.post('/:id/upload-video', adminAuth, videoUpload.single('video'), async (req, res) => {
  try {
    const { id } = req.params;

    if (!id.match(/^[0-9a-fA-F]{24}$/)) {
      return res.status(400).json({ error: 'Invalid content ID' });
    }

    if (!req.file) {
      return res.status(400).json({ error: 'No video file provided' });
    }

    // Check content exists
    const content = await Content.findById(id);
    if (!content) {
      return res.status(404).json({ error: 'Content not found' });
    }

    console.log(`Uploading video for content ${id}: ${req.file.originalname}`);

    // Upload to Cloudinary
    const uploadResult = await imageService.uploadVideoToCloudinary(req.file.buffer, id);

    // Update content with video information
    content.video = {
      cloudinaryUrl: uploadResult.url,
      cloudinaryPublicId: uploadResult.publicId,
      thumbnail: uploadResult.thumbnail,
      duration: uploadResult.duration,
      format: uploadResult.format,
      fileSize: uploadResult.fileSize,
      sourceType: 'upload',
      uploadedAt: new Date()
    };

    // Increment version
    content.version += 1;

    const updatedContent = await content.save();

    console.log(`Video uploaded successfully: ${uploadResult.publicId} (Duration: ${uploadResult.duration}s)`);

    res.json({
      message: 'Video uploaded successfully',
      content: updatedContent,
      video: uploadResult
    });
  } catch (error) {
    console.error('Error uploading video:', error);
    res.status(500).json({ error: `Video upload failed: ${error.message}` });
  }
});

// Update content item (overlay, playback settings)
router.put('/:id([0-9a-fA-F]{24})', adminAuth, async (req, res) => {
  try {
    const { id } = req.params;
    const { overlay, playback, contentType } = req.body;

    if (!id.match(/^[0-9a-fA-F]{24}$/)) {
      return res.status(400).json({ error: 'Invalid content ID' });
    }

    const content = await Content.findById(id);
    if (!content) {
      return res.status(404).json({ error: 'Content not found' });
    }

    // Store previous version before updating
    if (content.version > 1) {
      content.previousVersions.push({
        version: content.version - 1,
        videoUrl: content.video.cloudinaryUrl,
        overlay: content.overlay,
        playback: content.playback,
        archivedAt: new Date()
      });
    }

    // Update fields if provided
    if (overlay) {
      content.overlay = { ...content.overlay, ...overlay };
    }
    if (playback) {
      content.playback = { ...content.playback, ...playback };
    }
    if (contentType) {
      const validTypes = ['hero-video', 'banner', 'hero-overlay'];
      if (validTypes.includes(contentType)) {
        content.contentType = contentType;
      }
    }

    content.version += 1;
    content.metadata.lastModifiedBy = req.user?._id;

    const updatedContent = await content.save();

    console.log(`Content updated: ${id} (v${updatedContent.version})`);

    // Emit Socket.io event
    emitContentEvent(req, 'contentUpdated', {
      _id: updatedContent._id,
      contentType: updatedContent.contentType,
      status: updatedContent.status,
      version: updatedContent.version,
      updatedAt: updatedContent.updatedAt
    });

    res.json(updatedContent);
  } catch (error) {
    console.error('Error updating content:', error);
    res.status(500).json({ error: 'Failed to update content' });
  }
});

// Delete content item
router.delete('/:id([0-9a-fA-F]{24})', adminAuth, async (req, res) => {
  try {
    const { id } = req.params;

    if (!id.match(/^[0-9a-fA-F]{24}$/)) {
      return res.status(400).json({ error: 'Invalid content ID' });
    }

    const content = await Content.findById(id);
    if (!content) {
      return res.status(404).json({ error: 'Content not found' });
    }

    // Delete video from Cloudinary if exists
    if (content.video?.cloudinaryPublicId) {
      await imageService.deleteImageFromCloudinary(content.video.cloudinaryPublicId);
      console.log(`Deleted video from Cloudinary: ${content.video.cloudinaryPublicId}`);
    }

    // Delete content from database
    await Content.findByIdAndDelete(id);

    console.log(`Content deleted: ${id}`);

    // Emit Socket.io event
    emitContentEvent(req, 'contentDeleted', {
      _id: id,
      deletedAt: new Date()
    });

    res.json({ message: 'Content deleted successfully' });
  } catch (error) {
    console.error('Error deleting content:', error);
    res.status(500).json({ error: 'Failed to delete content' });
  }
});

// Publish content
router.put('/:id/publish', adminAuth, async (req, res) => {
  try {
    const { id } = req.params;

    if (!id.match(/^[0-9a-fA-F]{24}$/)) {
      return res.status(400).json({ error: 'Invalid content ID' });
    }

    const content = await Content.findById(id);
    if (!content) {
      return res.status(404).json({ error: 'Content not found' });
    }

    // Validate video exists
    if (!content.video?.cloudinaryUrl) {
      return res.status(400).json({ error: 'Cannot publish content without video' });
    }

    // Archive other published content of same type (only one published version at a time)
    await Content.updateMany(
      {
        _id: { $ne: id },
        contentType: content.contentType,
        status: 'published'
      },
      { status: 'archived' }
    );

    content.status = 'published';
    content.metadata.lastModifiedBy = req.user?._id;

    const publishedContent = await content.save();

    console.log(`Content published: ${id} (${content.contentType})`);

    // Emit Socket.io event
    emitContentEvent(req, 'contentPublished', {
      _id: publishedContent._id,
      contentType: publishedContent.contentType,
      status: publishedContent.status,
      video: publishedContent.video,
      overlay: publishedContent.overlay,
      playback: publishedContent.playback,
      publishedAt: new Date()
    });

    res.json({
      message: 'Content published successfully',
      content: publishedContent
    });
  } catch (error) {
    console.error('Error publishing content:', error);
    res.status(500).json({ error: 'Failed to publish content' });
  }
});

// Archive content
router.put('/:id/archive', adminAuth, async (req, res) => {
  try {
    const { id } = req.params;

    if (!id.match(/^[0-9a-fA-F]{24}$/)) {
      return res.status(400).json({ error: 'Invalid content ID' });
    }

    const content = await Content.findById(id);
    if (!content) {
      return res.status(404).json({ error: 'Content not found' });
    }

    content.status = 'archived';
    content.metadata.lastModifiedBy = req.user?._id;

    const archivedContent = await content.save();

    console.log(`Content archived: ${id}`);

    // Emit Socket.io event
    emitContentEvent(req, 'contentArchived', {
      _id: archivedContent._id,
      contentType: archivedContent.contentType,
      status: archivedContent.status,
      archivedAt: new Date()
    });

    res.json({
      message: 'Content archived successfully',
      content: archivedContent
    });
  } catch (error) {
    console.error('Error archiving content:', error);
    res.status(500).json({ error: 'Failed to archive content' });
  }
});

// ===== LOGO MANAGEMENT ENDPOINTS =====

// Get current logo (public endpoint)
router.get('/logo/current', async (req, res) => {
  try {
    console.log('🔍 [Logo] Fetching current logo...');
    
    // Use aggregation to find logo regardless of contentType
    const content = await Content.findOne({ 
      'logo.cloudinaryUrl': { $exists: true, $ne: null, $ne: '' }
    }).sort({ 'logo.uploadedAt': -1 });
    
    if (!content || !content.logo || !content.logo.cloudinaryUrl) {
      console.log('⚠️ [Logo] No logo found in database');
      return res.json({ logo: null });
    }

    console.log('✅ [Logo] Logo found:', {
      publicId: content.logo.cloudinaryPublicId,
      url: content.logo.cloudinaryUrl,
      uploadedAt: content.logo.uploadedAt
    });
    res.json({ logo: content.logo });
  } catch (error) {
    console.error('❌ [Logo] Error fetching logo:', error);
    res.status(500).json({ error: 'Failed to fetch logo' });
  }
});

// Get current logo (alias for admin panel)
router.get('/logo', async (req, res) => {
  try {
    // Use aggregation to find logo regardless of contentType
    const content = await Content.findOne({ 
      'logo.cloudinaryUrl': { $exists: true, $ne: null, $ne: '' }
    }).sort({ 'logo.uploadedAt': -1 });
    
    if (!content || !content.logo || !content.logo.cloudinaryUrl) {
      return res.json({ logo: null });
    }

    res.json({ logo: content.logo });
  } catch (error) {
    console.error('Error fetching logo:', error);
    res.status(500).json({ error: 'Failed to fetch logo' });
  }
});

// Upload logo (SVG only)
router.post('/logo', adminAuth, async (req, res) => {
  try {
    // Handle multipart form data with multer
    const multer = require('multer');
    const upload = multer({
      storage: multer.memoryStorage(),
      limits: { fileSize: 2 * 1024 * 1024 }, // 2MB max
      fileFilter: (req, file, cb) => {
        // Only accept SVG files
        const validMimes = ['image/svg+xml'];
        const validExtensions = ['.svg'];
        
        // Check MIME type
        if (!validMimes.includes(file.mimetype)) {
          return cb(new Error('Invalid file type. Only SVG files are allowed.'));
        }
        
        // Check file extension
        const fileExt = file.originalname.substring(file.originalname.lastIndexOf('.')).toLowerCase();
        if (!validExtensions.includes(fileExt)) {
          return cb(new Error('Invalid file extension. Only .svg files are allowed.'));
        }
        
        cb(null, true);
      }
    });

    // Manually create upload middleware instance for this route
    upload.single('logo')(req, res, async (err) => {
      if (err) {
        console.error('❌ [Logo] Upload validation error:', err.message);
        return res.status(400).json({ error: err.message });
      }

      if (!req.file) {
        console.error('❌ [Logo] No file provided');
        return res.status(400).json({ error: 'No logo file provided' });
      }

      try {
        console.log('📤 [Logo] Starting upload for:', {
          filename: req.file.originalname,
          mimetype: req.file.mimetype,
          size: req.file.size
        });

        // If this is an SVG, sanitize it server-side before uploading to Cloudinary
        let bufferToUpload = req.file.buffer;
        if (req.file.mimetype === 'image/svg+xml') {
          try {
            const svgText = req.file.buffer.toString('utf8');
            const sanitized = sanitizeSvg(svgText);
            bufferToUpload = Buffer.from(sanitized, 'utf8');
            console.log('🔐 [Logo] SVG sanitized via SVGO, length:', bufferToUpload.length);
          } catch (sanErr) {
            console.warn('⚠️ [Logo] SVG sanitization failed, aborting upload:', sanErr.message);
            return res.status(400).json({ error: 'SVG sanitization failed - file rejected' });
          }
        }

        // Upload to Cloudinary using dedicated SVG upload path
        const uploadResult = await imageService.uploadSvgToCloudinary(
          bufferToUpload,
          'navbar-logo'
        );

        console.log('☁️ [Logo] Uploaded to Cloudinary:', {
          publicId: uploadResult.publicId,
          url: uploadResult.url
        });

        // Find the logo content document - check for contentType: 'logo' first
        let content = await Content.findOne({ 'contentType': 'logo' });
        
        if (!content) {
          // Try to find any document with a logo
          console.log('🔍 [Logo] No logo content found, searching for existing logo document...');
          content = await Content.findOne({ 'logo.cloudinaryUrl': { $exists: true, $ne: null } });
        }
        
        if (!content) {
          // Create new content document for logo if it doesn't exist
          console.log('✨ [Logo] Creating new logo document...');
          content = new Content({
            contentType: 'logo',
            status: 'published',
            video: {
              cloudinaryUrl: '',
              cloudinaryPublicId: '',
            },
            logo: {
              cloudinaryPublicId: uploadResult.publicId,
              cloudinaryUrl: uploadResult.url,
              uploadedAt: new Date()
            }
          });
        } else {
          // Delete old logo from Cloudinary if it exists
          if (content.logo?.cloudinaryPublicId) {
            try {
              console.log('🗑️ [Logo] Deleting old logo from Cloudinary:', content.logo.cloudinaryPublicId);
              await imageService.deleteImageFromCloudinary(content.logo.cloudinaryPublicId);
              console.log('✅ [Logo] Old logo deleted successfully');
            } catch (deleteErr) {
              console.warn('⚠️ [Logo] Could not delete old logo:', deleteErr.message);
            }
          }

          // Update logo
          console.log('🔄 [Logo] Updating existing logo document...');
          content.logo = {
            cloudinaryPublicId: uploadResult.publicId,
            cloudinaryUrl: uploadResult.url,
            uploadedAt: new Date()
          };
        }

        const savedContent = await content.save();

        console.log('✅ [Logo] Logo saved to database:', {
          _id: savedContent._id,
          publicId: savedContent.logo.cloudinaryPublicId,
          url: savedContent.logo.cloudinaryUrl,
          uploadedAt: savedContent.logo.uploadedAt
        });

        // Emit Socket.io event for navbar update
        console.log('📡 [Logo] Emitting logoUpdated event via Socket.io');
        emitContentEvent(req, 'logoUpdated', {
          logo: savedContent.logo
        });

        res.json({
          message: 'SVG logo uploaded successfully',
          logo: savedContent.logo
        });
      } catch (uploadErr) {
        console.error('Error uploading SVG logo to Cloudinary:', uploadErr);
        res.status(500).json({ 
          error: uploadErr.message || 'Failed to upload SVG logo to Cloudinary' 
        });
      }
    });
  } catch (error) {
    console.error('Error in SVG logo upload:', error);
    res.status(500).json({ error: 'Failed to process SVG logo upload' });
  }
});

// Delete logo
router.delete('/logo', adminAuth, async (req, res) => {
  try {
    console.log('🗑️  [Logo] Starting delete operation...');

    // Find the logo content document - check for contentType: 'logo' first
    let content = await Content.findOne({ 'contentType': 'logo' });
    console.log('🔍 [Logo] Searched by contentType, found:', content ? 'YES' : 'NO');
    
    if (!content) {
      // Try to find any document with a logo
      console.log('🔍 [Logo] Searching by logo URL existence...');
      content = await Content.findOne({ 
        'logo.cloudinaryUrl': { $exists: true, $ne: null, $ne: '' }
      });
      console.log('🔍 [Logo] Search result:', content ? 'FOUND' : 'NOT FOUND');
    }

    if (!content || !content.logo || !content.logo.cloudinaryUrl) {
      console.log('⚠️ [Logo] No logo found to delete');
      return res.json({ message: 'No logo to delete' });
    }

    console.log('📋 [Logo] Logo to delete:', {
      _id: content._id,
      publicId: content.logo.cloudinaryPublicId,
      url: content.logo.cloudinaryUrl
    });

    // Delete from Cloudinary
    if (content.logo.cloudinaryPublicId) {
      try {
        console.log('☁️ [Logo] Deleting from Cloudinary:', content.logo.cloudinaryPublicId);
        await imageService.deleteImageFromCloudinary(content.logo.cloudinaryPublicId);
        console.log('✅ [Logo] Successfully deleted from Cloudinary');
      } catch (deleteErr) {
        console.warn('⚠️ [Logo] Could not delete from Cloudinary:', deleteErr.message);
      }
    }

    // Clear logo from content by removing the logo field entirely
    console.log('🔄 [Logo] Clearing logo from database document...');
    content.logo = undefined;
    const savedContent = await content.save();
    console.log('✅ [Logo] Logo cleared from database');

    // Emit Socket.io event for navbar update
    console.log('📡 [Logo] Emitting logoDeleted event via Socket.io');
    emitContentEvent(req, 'logoDeleted', {});

    console.log('✅ [Logo] Delete operation completed successfully');
    res.json({ message: 'Logo deleted successfully' });
  } catch (error) {
    console.error('❌ [Logo] Error deleting logo:', {
      message: error.message,
      stack: error.stack
    });
    res.status(500).json({ error: 'Failed to delete logo' });
  }
});

module.exports = router;
