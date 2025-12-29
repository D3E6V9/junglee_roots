import React, { useState, useEffect } from 'react';
import axios from '../utils/axiosConfig';
import './ContentForm.css';

export default function ContentForm({ content, isEditMode = false, onBack, onSuccess }) {
  // Form state
  const [formData, setFormData] = useState({
    contentType: 'hero-video',
    overlay: {
      enabled: true,
      heading: 'Artistry in Miniature',
      subheading: 'Discover the ancient art of Bonsai cultivation',
      ctaText: 'Explore Collection',
      ctaLink: '/shop',
      textPosition: 'center',
      backgroundColor: 'rgba(0, 0, 0, 0.3)'
    },
    playback: {
      autoplay: true,
      loop: true,
      muted: true,
      controls: false,
      preload: 'metadata'
    },
    status: 'draft'
  });

  const [videoFile, setVideoFile] = useState(null);
  const [videoPreview, setVideoPreview] = useState(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isUploading, setIsUploading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  // Load existing content on edit
  useEffect(() => {
    if (isEditMode && content) {
      setFormData({
        contentType: content.contentType || 'hero-video',
        overlay: content.overlay || formData.overlay,
        playback: content.playback || formData.playback,
        status: content.status || 'draft'
      });

      if (content.video?.cloudinaryUrl) {
        setVideoPreview(content.video.cloudinaryUrl);
      }
    }
  }, [isEditMode, content]);

  // Handle input change for overlay text
  const handleOverlayChange = (field, value) => {
    setFormData((prev) => ({
      ...prev,
      overlay: {
        ...prev.overlay,
        [field]: value
      }
    }));
  };

  // Handle checkbox change for playback settings
  const handlePlaybackChange = (field, value) => {
    setFormData((prev) => ({
      ...prev,
      playback: {
        ...prev.playback,
        [field]: value
      }
    }));
  };

  // Handle video file selection
  const handleVideoSelect = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file type
    const validTypes = ['video/mp4', 'video/webm', 'video/ogg'];
    if (!validTypes.includes(file.type)) {
      setError('Invalid file type. Please upload MP4, WebM, or OGV format.');
      return;
    }

    // Validate file size (100MB max)
    if (file.size > 100 * 1024 * 1024) {
      setError('File too large. Maximum size is 100MB.');
      return;
    }

    setVideoFile(file);
    setError(null);

    // Create preview
    const reader = new FileReader();
    reader.onload = (e) => {
      setVideoPreview(e.target?.result);
    };
    reader.readAsDataURL(file);
  };

  // Handle video upload (drag and drop)
  const handleVideoDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();

    const file = e.dataTransfer?.files?.[0];
    if (file) {
      handleVideoSelect({ target: { files: [file] } });
    }
  };

  // Upload video to Cloudinary
  const uploadVideo = async (contentId) => {
    if (!videoFile) {
      return; // No new video to upload
    }

    try {
      setIsUploading(true);
      setError(null);

      const formDataForUpload = new FormData();
      formDataForUpload.append('video', videoFile);

      const response = await axios.post(`/api/admin/content/${contentId}/upload-video`, formDataForUpload, {
        headers: {
          'Content-Type': 'multipart/form-data'
        },
        onUploadProgress: (progressEvent) => {
          const percentCompleted = Math.round(
            (progressEvent.loaded * 100) / progressEvent.total
          );
          setUploadProgress(percentCompleted);
        }
      });

      console.log('Video uploaded successfully:', response.data);
      setVideoFile(null);
      setUploadProgress(0);
      return response.data.content;
    } catch (error) {
      console.error('Video upload error:', error);
      setError(error.response?.data?.error || 'Failed to upload video');
      throw error;
    } finally {
      setIsUploading(false);
    }
  };

  // Handle form submission
  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      setIsSaving(true);
      setError(null);
      setSuccess(null);

      let savedContent;

      if (isEditMode && content) {
        // Update existing content
        const response = await axios.put(`/api/admin/content/${content._id}`, {
          overlay: formData.overlay,
          playback: formData.playback,
          status: formData.status
        });
        savedContent = response.data;
      } else {
        // Create new content
        const response = await axios.post('/api/admin/content', {
          contentType: formData.contentType,
          overlay: formData.overlay,
          playback: formData.playback,
          status: formData.status
        });
        savedContent = response.data;
      }

      // Upload video if provided
      if (videoFile) {
        savedContent = await uploadVideo(savedContent._id);
      }

      setSuccess(
        isEditMode
          ? 'Content updated successfully!'
          : 'Content created successfully! Upload a video to continue.'
      );

      // Reset form
      setTimeout(() => {
        if (onSuccess) {
          onSuccess(savedContent);
        }
      }, 1500);
    } catch (error) {
      console.error('Error saving content:', error);
      setError(error.response?.data?.error || 'Failed to save content');
    } finally {
      setIsSaving(false);
    }
  };

  // Character count helpers
  const headingCount = formData.overlay.heading.length;
  const subheadingCount = formData.overlay.subheading.length;
  const ctaTextCount = formData.overlay.ctaText.length;

  return (
    <form className="content-form" onSubmit={handleSubmit}>
      <div className="form-header">
        <h2>{isEditMode ? '✏️ Edit Content' : '🎬 New Hero Video'}</h2>
        <button type="button" className="btn-close" onClick={onBack}>
          ✕
        </button>
      </div>

      {error && (
        <div className="form-error">
          {error}
        </div>
      )}

      {success && (
        <div className="form-success">
          {success}
        </div>
      )}

      {/* Section 1: Video Upload */}
      <div className="form-section">
        <h3 className="section-title">
          <span className="section-icon">🎥</span>
          Video Upload
        </h3>

        {videoPreview ? (
          <div className="video-preview">
            <video
              src={videoPreview}
              controls
              width="100%"
              style={{ borderRadius: '8px' }}
            />
            {videoFile && (
              <p className="small-text" style={{ marginTop: '0.5rem' }}>
                New video selected: {videoFile.name}
              </p>
            )}
          </div>
        ) : (
          <div
            className="video-upload-zone"
            onDrop={handleVideoDrop}
            onDragOver={(e) => {
              e.preventDefault();
              e.currentTarget.classList.add('dragging');
            }}
            onDragLeave={(e) => e.currentTarget.classList.remove('dragging')}
          >
            <div className="upload-icon">📹</div>
            <p className="upload-text">Drag and drop your video here</p>
            <p className="upload-hint">or</p>
            <label style={{ cursor: 'pointer' }}>
              <span style={{ color: '#667d4a', textDecoration: 'underline', fontWeight: '600' }}>
                browse files
              </span>
              <input
                type="file"
                accept="video/mp4,video/webm,video/ogg"
                onChange={handleVideoSelect}
                style={{ display: 'none' }}
              />
            </label>
            <p className="upload-hint">
              Supported formats: MP4, WebM, OGV (Max 100MB, 1920x1080 recommended)
            </p>
          </div>
        )}

        {isUploading && (
          <div className="upload-progress">
            <div className="progress-bar">
              <div className="progress-fill" style={{ width: `${uploadProgress}%` }} />
            </div>
            <p className="small-text">{uploadProgress}% uploaded</p>
          </div>
        )}
      </div>

      {/* Section 2: Overlay Text Configuration */}
      <div className="form-section">
        <h3 className="section-title">
          <span className="section-icon">✍️</span>
          Overlay Text
        </h3>

        <div className="checkbox-group">
          <input
            type="checkbox"
            id="overlay-enabled"
            checked={formData.overlay.enabled}
            onChange={(e) => handleOverlayChange('enabled', e.target.checked)}
          />
          <label htmlFor="overlay-enabled" className="checkbox-label">
            Enable text overlay
          </label>
        </div>

        {formData.overlay.enabled && (
          <>
            <div className="form-group">
              <label className="form-label">
                Heading (Max 100 characters)
              </label>
              <input
                type="text"
                className="form-input"
                value={formData.overlay.heading}
                onChange={(e) => handleOverlayChange('heading', e.target.value)}
                maxLength={100}
                placeholder="Main heading"
              />
              <div className="char-count">{headingCount}/100</div>
            </div>

            <div className="form-group">
              <label className="form-label">
                Subheading (Max 300 characters)
              </label>
              <textarea
                className="form-input"
                rows={3}
                value={formData.overlay.subheading}
                onChange={(e) => handleOverlayChange('subheading', e.target.value)}
                maxLength={300}
                placeholder="Secondary text description"
              />
              <div className="char-count">{subheadingCount}/300</div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label className="form-label">
                  CTA Button Text (Max 50 characters)
                </label>
                <input
                  type="text"
                  className="form-input"
                  value={formData.overlay.ctaText}
                  onChange={(e) => handleOverlayChange('ctaText', e.target.value)}
                  maxLength={50}
                  placeholder="Button text"
                />
                <div className="char-count">{ctaTextCount}/50</div>
              </div>

              <div className="form-group">
                <label className="form-label">CTA Button Link</label>
                <input
                  type="text"
                  className="form-input"
                  value={formData.overlay.ctaLink}
                  onChange={(e) => handleOverlayChange('ctaLink', e.target.value)}
                  placeholder="/shop"
                />
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Text Position</label>
                <select
                  className="form-input"
                  value={formData.overlay.textPosition}
                  onChange={(e) => handleOverlayChange('textPosition', e.target.value)}
                >
                  <option value="center">Center (Recommended)</option>
                  <option value="top">Top</option>
                  <option value="bottom">Bottom</option>
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Overlay Background Color</label>
                <input
                  type="text"
                  className="form-input"
                  value={formData.overlay.backgroundColor}
                  onChange={(e) => handleOverlayChange('backgroundColor', e.target.value)}
                  placeholder="rgba(0, 0, 0, 0.3)"
                />
              </div>
            </div>
          </>
        )}
      </div>

      {/* Section 3: Playback Settings */}
      <div className="form-section">
        <h3 className="section-title">
          <span className="section-icon">⚙️</span>
          Playback Settings
        </h3>

        <div className="checkbox-group">
          <input
            type="checkbox"
            id="autoplay"
            checked={formData.playback.autoplay}
            onChange={(e) => handlePlaybackChange('autoplay', e.target.checked)}
          />
          <label htmlFor="autoplay" className="checkbox-label">
            Autoplay
          </label>
        </div>

        <div className="checkbox-group">
          <input
            type="checkbox"
            id="loop"
            checked={formData.playback.loop}
            onChange={(e) => handlePlaybackChange('loop', e.target.checked)}
          />
          <label htmlFor="loop" className="checkbox-label">
            Loop
          </label>
        </div>

        <div className="checkbox-group">
          <input
            type="checkbox"
            id="muted"
            checked={formData.playback.muted}
            onChange={(e) => handlePlaybackChange('muted', e.target.checked)}
          />
          <label htmlFor="muted" className="checkbox-label">
            Muted
          </label>
        </div>

        <div className="checkbox-group">
          <input
            type="checkbox"
            id="controls"
            checked={formData.playback.controls}
            onChange={(e) => handlePlaybackChange('controls', e.target.checked)}
          />
          <label htmlFor="controls" className="checkbox-label">
            Show Controls
          </label>
        </div>

        <div className="form-group">
          <label className="form-label">Preload</label>
          <select
            className="form-input"
            value={formData.playback.preload}
            onChange={(e) => handlePlaybackChange('preload', e.target.value)}
          >
            <option value="none">None</option>
            <option value="metadata">Metadata Only</option>
            <option value="auto">Auto (Recommended)</option>
          </select>
        </div>
      </div>

      {/* Section 4: Publishing & Status */}
      <div className="form-section">
        <h3 className="section-title">
          <span className="section-icon">📋</span>
          Status
        </h3>

        <div className="form-group">
          <label className="form-label">Publishing Status</label>
          <select
            className="form-input"
            value={formData.status}
            onChange={(e) =>
              setFormData((prev) => ({
                ...prev,
                status: e.target.value
              }))
            }
          >
            <option value="draft">Draft (Not Published)</option>
            <option value="published">Published (Live)</option>
            <option value="archived">Archived</option>
          </select>
          <p className="small-text" style={{ marginTop: '0.5rem' }}>
            {formData.status === 'draft' &&
              '✏️ Draft: Content saved but not visible to users'}
            {formData.status === 'published' &&
              '✅ Published: This content is live on your website'}
            {formData.status === 'archived' &&
              '📦 Archived: Content hidden from users'}
          </p>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="form-actions">
        <button type="button" className="btn btn-secondary" onClick={onBack}>
          Cancel
        </button>
        <button
          type="submit"
          className="btn btn-primary"
          disabled={isSaving || isUploading}
        >
          {isSaving ? '💾 Saving...' : isEditMode ? '✏️ Update' : '➕ Create'}
        </button>
      </div>
    </form>
  );
}
