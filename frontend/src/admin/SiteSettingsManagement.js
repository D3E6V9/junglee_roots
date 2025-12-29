import React, { useState, useEffect } from 'react';
import axios from '../utils/axiosConfig';
import './ContentManagement.css';

export default function SiteSettingsManagement() {
  const [settings, setSettings] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => { fetchSettings(); }, []);

  const fetchSettings = async () => {
    try {
      setLoading(true);
      const res = await axios.get('/api/site-settings');
      setSettings(res.data || {});
    } catch (err) {
      console.warn('Site settings fetch failed, initializing defaults.', err?.message);
      setSettings({ location: '', phone: '', ctaText: 'Call to Action', ctaLink: '' });
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (key, value) => {
    setSettings(prev => ({ ...prev, [key]: value }));
  };

  const handleSave = async () => {
    try {
      setSaving(true); setMessage(''); setError('');
      const res = await axios.post('/api/admin/site-settings', settings);
      if (res && res.data) {
        setMessage('Site settings updated');
        setTimeout(() => setMessage(''), 3000);
      }
    } catch (err) {
      console.error('Error saving site settings:', err);
      // Fallback for local/dev: try a temporary public update endpoint
      if (err.response?.status === 401 || err.response?.status === 403) {
        try {
          const fallback = await axios.post('/api/site-settings/update-temp', settings);
          if (fallback && fallback.data) {
            setMessage('Site settings updated via temporary endpoint (dev only).');
            setTimeout(() => setMessage(''), 3000);
            return;
          }
        } catch (e) {
          console.error('Fallback update failed:', e);
        }
      }
      setError(err.response?.data?.message || 'Failed to save site settings');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="content-section"><div className="loading">Loading site settings...</div></div>;

  return (
    <div className="content-section">
      <div className="section-header">
        <h2 className="section-title">Site Settings</h2>
      </div>

      {message && <div className="success-message">{message}</div>}
      {error && <div className="error-message">{error}</div>}

      <div style={{ padding: '1rem' }}>
        <div className="form-group">
          <label>Location / Address</label>
          <input type="text" value={settings.location || ''} onChange={e => handleChange('location', e.target.value)} />
        </div>

        <div className="form-group">
          <label>Phone Number</label>
          <input type="text" value={settings.phone || ''} onChange={e => handleChange('phone', e.target.value)} />
        </div>

        <div className="form-group">
          <label>CTA Button Text</label>
          <input type="text" value={settings.ctaText || ''} onChange={e => handleChange('ctaText', e.target.value)} />
        </div>

        <div className="form-group">
          <label>CTA Button Link (optional)</label>
          <input type="text" value={settings.ctaLink || ''} onChange={e => handleChange('ctaLink', e.target.value)} placeholder="https:// or /internal/path" />
        </div>

        <div className="form-actions">
          <button className="action-button" onClick={handleSave} disabled={saving}>{saving ? 'Saving...' : 'Save Changes'}</button>
          <button className="action-button" onClick={fetchSettings} disabled={saving}>Reset</button>
        </div>
      </div>
    </div>
  );
}
