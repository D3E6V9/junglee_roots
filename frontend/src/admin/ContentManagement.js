import React, { useState, useEffect } from 'react';
import axios from '../utils/axiosConfig';
import io from 'socket.io-client';
import './ContentManagement.css';
import ContentForm from './ContentForm';
import SvgLogoUploader from './SvgLogoUploader';

export default function ContentManagement() {
  // State for content list
  const [contentList, setContentList] = useState([]);
  const [loadingList, setLoadingList] = useState(false);
  const [listError, setListError] = useState(null);

  // State for UI navigation
  const [activeSection, setActiveSection] = useState('list'); // 'list' | 'create' | 'edit' | 'logo'
  const [selectedContent, setSelectedContent] = useState(null);
  const [currentLogo, setCurrentLogo] = useState(null);

  // Socket.io connection
  useEffect(() => {
    const socket = io(process.env.REACT_APP_SOCKET_URL || 'http://localhost:5000', {
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      reconnectionAttempts: 5
    });

    // Listen for real-time content events
    socket.on('contentCreated', (data) => {
      console.log('Content created via Socket.io:', data);
      fetchContentList();
    });

    socket.on('contentUpdated', (data) => {
      console.log('Content updated via Socket.io:', data);
      fetchContentList();
    });

    socket.on('contentPublished', (data) => {
      console.log('Content published via Socket.io:', data);
      fetchContentList();
    });

    socket.on('contentArchived', (data) => {
      console.log('Content archived via Socket.io:', data);
      fetchContentList();
    });

    socket.on('contentDeleted', (data) => {
      console.log('Content deleted via Socket.io:', data);
      fetchContentList();
    });

    // Logo events
    socket.on('logoUpdated', (data) => {
      console.log('Logo updated via Socket.io:', data);
      fetchLogo();
    });

    socket.on('logoDeleted', () => {
      console.log('Logo deleted via Socket.io');
      setCurrentLogo(null);
    });

    return () => {
      socket.disconnect();
    };
  }, []);

  // Fetch content list
  const fetchContentList = async () => {
    try {
      setLoadingList(true);
      setListError(null);

      const response = await axios.get('/api/admin/content');
      console.log('📋 API Response:', response);
      console.log('📋 Response data type:', typeof response.data);
      console.log('📋 Is array?', Array.isArray(response.data));
      const data = Array.isArray(response.data) ? response.data : (response.data?.data || []);
      console.log('✅ Setting content list:', data);
      setContentList(data);
    } catch (error) {
      console.error('Error fetching content list:', error);
      setListError(error.response?.data?.error || 'Failed to load content');
    } finally {
      setLoadingList(false);
    }
  };

  // Load content on mount
  useEffect(() => {
    fetchContentList();
    fetchLogo();
  }, []);

  // fetch current logo
  const fetchLogo = async () => {
    try {
      const res = await axios.get('/api/content/logo');
      const logo = res.data?.logo || null;
      setCurrentLogo(logo);
    } catch (error) {
      console.error('Error fetching current logo:', error);
    }
  };

  // Handle create button click
  const handleCreateNew = () => {
    setSelectedContent(null);
    setActiveSection('create');
  };

  // Handle edit button click
  const handleEdit = (content) => {
    setSelectedContent(content);
    setActiveSection('edit');
  };

  // Handle delete
  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this content? This action cannot be undone.')) {
      return;
    }

    try {
      await axios.delete(`/api/admin/content/${id}`);
      console.log('Content deleted successfully');
      fetchContentList();
    } catch (error) {
      console.error('Error deleting content:', error);
      alert(error.response?.data?.error || 'Failed to delete content');
    }
  };

  // Handle publish
  const handlePublish = async (id) => {
    try {
      await axios.put(`/api/admin/content/${id}/publish`);
      console.log('Content published successfully');
      fetchContentList();
    } catch (error) {
      console.error('Error publishing content:', error);
      alert(error.response?.data?.error || 'Failed to publish content');
    }
  };

  // Handle archive
  const handleArchive = async (id) => {
    try {
      await axios.put(`/api/admin/content/${id}/archive`);
      console.log('Content archived successfully');
      fetchContentList();
    } catch (error) {
      console.error('Error archiving content:', error);
      alert(error.response?.data?.error || 'Failed to archive content');
    }
  };

  // Handle back to list
  const handleBackToList = () => {
    setActiveSection('list');
    setSelectedContent(null);
    fetchContentList();
  };

  // Logo upload UI removed — logo management is handled server-side only now.

  // Render list view
  const renderListView = () => (
    <div className="content-management">
      <div className="content-header">
        <h2>Content Management</h2>
          <div className="content-actions">
          <button className="action-button" onClick={handleCreateNew}>
            ➕ New Hero Video
          </button>
          <button className="action-button" onClick={() => setActiveSection('logo')} title="Manage Logo">
            🎨 Manage Logo
          </button>
          <button className="action-button" onClick={fetchContentList} title="Refresh">
            🔄 Refresh
          </button>
        </div>
      </div>

      {listError && (
        <div className="error-message">
          {listError}
        </div>
      )}

      {loadingList ? (
        <div className="loading">Loading content...</div>
      ) : contentList.length === 0 ? (
        <div className="empty-state">
          <p>No content yet. Create your first hero video!</p>
          <button className="action-button" onClick={handleCreateNew}>
            ➕ Create New Content
          </button>
        </div>
      ) : (
        <div className="content-list">
          <table className="content-table">
            <thead>
              <tr>
                <th>Type</th>
                <th>Status</th>
                <th>Heading</th>
                <th>Uploaded</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {contentList.map((content) => (
                <tr key={content._id}>
                  <td>
                    <span className="badge badge-type">
                      {content.contentType === 'hero-video' ? '🎬 Hero Video' : content.contentType}
                    </span>
                  </td>
                  <td>
                    <span className={`status-badge status-${content.status}`}>
                      {content.status.charAt(0).toUpperCase() + content.status.slice(1)}
                    </span>
                  </td>
                  <td className="truncate">
                    {content.overlay?.heading || 'Untitled'}
                  </td>
                  <td className="small-text">
                    {new Date(content.createdAt).toLocaleDateString()}
                  </td>
                  <td>
                    <div className="content-actions-cell">
                      <button
                        className="action-icon-button"
                        onClick={() => handleEdit(content)}
                        title="Edit"
                      >
                        ✏️
                      </button>
                      {content.status !== 'published' && (
                        <button
                          className="action-icon-button"
                          onClick={() => handlePublish(content._id)}
                          title="Publish"
                        >
                          📤
                        </button>
                      )}
                      {content.status !== 'archived' && (
                        <button
                          className="action-icon-button"
                          onClick={() => handleArchive(content._id)}
                          title="Archive"
                        >
                          📦
                        </button>
                      )}
                      <button
                        className="action-icon-button delete"
                        onClick={() => handleDelete(content._id)}
                        title="Delete"
                      >
                        🗑️
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );

  // Render form view
  const renderFormView = () => (
    <ContentForm
      content={selectedContent}
      isEditMode={activeSection === 'edit'}
      onBack={handleBackToList}
      onSuccess={handleBackToList}
    />
  );

  return (
    <div className="content-management-container">
      {activeSection === 'list' ? (
        renderListView()
      ) : (
        renderFormView()
      )}
      {activeSection === 'logo' && (
        <div style={{ marginTop: '1rem' }}>
          <button className="action-button" onClick={() => setActiveSection('list')}>
            ← Back
          </button>
          <div style={{ marginTop: '1rem' }}>
            <h2>Logo Management</h2>
            <p>Upload an SVG logo (server will sanitize and upload to Cloudinary).</p>
            <SvgLogoUploader currentLogo={currentLogo} onUploaded={(logo) => setCurrentLogo(logo)} />
            <div style={{ marginTop: '0.75rem' }}>
              {currentLogo?.cloudinaryPublicId && (
                <button className="action-button" onClick={async () => {
                  if (!confirm('Delete current logo?')) return;
                  try {
                    await axios.delete('/api/admin/content/logo');
                    setCurrentLogo(null);
                    alert('Logo deleted');
                  } catch (err) {
                    console.error(err);
                    alert(err.response?.data?.error || 'Failed to delete logo');
                  }
                }}>Delete logo</button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
