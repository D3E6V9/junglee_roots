import axios from '../utils/axiosConfig';

class ImageUploadService {
  /**
   * Upload profile photo
   * @param {File} file - Image file to upload
   * @returns {Promise<{url: string}>} - URL of uploaded image
   */
  async uploadProfilePhoto(file) {
    if (!file) {
      throw new Error('File is required');
    }

    // Validate file size (5MB max)
    const maxSize = 5 * 1024 * 1024;
    if (file.size > maxSize) {
      throw new Error('File too large (maximum 5MB)');
    }

    // Validate file type
    const validTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
    if (!validTypes.includes(file.type)) {
      throw new Error('Only JPG, PNG, WebP, and GIF images allowed');
    }

    // Create FormData
    const formData = new FormData();
    formData.append('profilePhoto', file);

    try {
      const response = await axios.put('/api/auth/profile', formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });

      return {
        url: response.data.user.profilePhoto,
        user: response.data.user
      };
    } catch (error) {
      throw new Error(
        error.response?.data?.message || 'Failed to upload image'
      );
    }
  }

  /**
   * Validate image before upload
   * @param {File} file - Image file to validate
   * @returns {Object} - Validation result {isValid: boolean, error?: string}
   */
  validateImage(file) {
    if (!file) {
      return { isValid: false, error: 'No file selected' };
    }

    // Check file size
    const maxSize = 5 * 1024 * 1024;
    if (file.size > maxSize) {
      return { 
        isValid: false, 
        error: 'File too large (maximum 5MB)' 
      };
    }

    // Check file type
    const validTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
    if (!validTypes.includes(file.type)) {
      return { 
        isValid: false, 
        error: 'Only JPG, PNG, WebP, and GIF images allowed' 
      };
    }

    // Check file dimensions (basic check)
    const minSize = 100;
    if (file.size < minSize) {
      return { 
        isValid: false, 
        error: 'File too small' 
      };
    }

    return { isValid: true };
  }

  /**
   * Get preview URL for image
   * @param {File} file - Image file
   * @returns {string} - Preview URL
   */
  getPreviewUrl(file) {
    if (!file) return null;
    return URL.createObjectURL(file);
  }

  /**
   * Release preview URL
   * @param {string} url - Preview URL to release
   */
  releasePreviewUrl(url) {
    if (url) {
      URL.revokeObjectURL(url);
    }
  }
}

export default new ImageUploadService();
