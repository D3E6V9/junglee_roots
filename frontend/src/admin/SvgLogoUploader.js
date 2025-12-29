import React, { useState } from 'react';
import axios from '../utils/axiosConfig';
import './SvgLogoUploader.css';

const MAX_FILE_SIZE = 2 * 1024 * 1024; // 2MB

export default function SvgLogoUploader({ currentLogo, onUploaded }) {
  const [file, setFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [error, setError] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);

  function reset() {
    setFile(null);
    setPreviewUrl(null);
    setError(null);
    setProgress(0);
  }

  const onSelectFile = (f) => {
    setError(null);
    if (!f) return reset();

    // basic validation
    const allowedMime = 'image/svg+xml';
    const ext = (f.name || '').toLowerCase().slice((Math.max(0, (f.name || '').lastIndexOf('.'))));
    if (f.type !== allowedMime && ext !== '.svg') {
      setError('Invalid file. Only SVG files are allowed.');
      return;
    }

    if (f.size > MAX_FILE_SIZE) {
      setError('File too large. Maximum size is 2MB.');
      return;
    }

    // create a blob URL for preview
    const url = URL.createObjectURL(f);
    setFile(f);
    setPreviewUrl(url);
  };

  const handleChoose = (e) => onSelectFile(e.target.files[0]);

  const handleDrop = (e) => {
    e.preventDefault();
    const dropped = e.dataTransfer?.files?.[0];
    if (dropped) onSelectFile(dropped);
  };

  const handleUpload = async () => {
    if (!file) return setError('Please select an SVG file first.');

    setError(null);
    setUploading(true);
    setProgress(0);
    try {
      const form = new FormData();
      form.append('logo', file);

      const res = await axios.post('/api/admin/content/logo', form, {
        headers: { 'Content-Type': 'multipart/form-data' },
        onUploadProgress: (ev) => {
          const pct = ev.total ? Math.round((ev.loaded / ev.total) * 100) : 0;
          setProgress(pct);
        }
      });

      if (res?.data?.logo) {
        onUploaded?.(res.data.logo);
        reset();
      }
    } catch (err) {
      setError(err.response?.data?.error || err.message || 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="svg-uploader">
      <div className="svg-uploader-columns">
        <div
          className={`drop-zone ${error ? 'error' : ''}`}
          onDragOver={(e) => e.preventDefault()}
          onDrop={handleDrop}
        >
          <input id="svg-file-input" type="file" accept=".svg,image/svg+xml" onChange={handleChoose} />
          <div className="drop-zone-inner">
            {previewUrl ? (
              <img src={previewUrl} alt="SVG preview" className="svg-preview" />
            ) : (
              <div className="drop-helper">
                <div className="big">Drop SVG here or</div>
                <label htmlFor="svg-file-input" className="choose-link">choose file</label>
                <div className="hint">Only .svg files, max 2MB.</div>
              </div>
            )}
          </div>
        </div>

        <div className="svg-uploader-controls">
          <div className="current-logo-section">
            <h4>Current logo</h4>
            {currentLogo?.cloudinaryUrl ? (
              <div className="current-logo-wrap">
                <img src={currentLogo.cloudinaryUrl} alt="current logo" className="current-logo-image" />
                <div className="meta">Uploaded: {currentLogo.uploadedAt ? new Date(currentLogo.uploadedAt).toLocaleString() : '—'}</div>
              </div>
            ) : (
              <div className="no-logo">No logo configured</div>
            )}
          </div>

          <div className="actions">
            <button className="btn" onClick={handleUpload} disabled={uploading || !file}>Upload SVG</button>
            <button className="btn ghost" onClick={reset} disabled={uploading && !file}>Reset</button>
          </div>

          {uploading && (
            <div className="progress">Uploading: {progress}%</div>
          )}

          {error && (
            <div className="error-message">{error}</div>
          )}
        </div>
      </div>
    </div>
  );
}
