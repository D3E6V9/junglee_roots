import React, { useState, useEffect } from 'react';
import axios from '../utils/axiosConfig';
import './PlantStylesTab.css';

export default function PlantStylesTab() {
  const [styles, setStyles] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editingStyle, setEditingStyle] = useState(null);
  const [formData, setFormData] = useState({
    displayName: '',
    description: ''
  });
  const [searchTerm, setSearchTerm] = useState('');
  const [formError, setFormError] = useState('');
  const [saveLoading, setSaveLoading] = useState(false);

  // Fetch plant styles
  const fetchStyles = async () => {
    setLoading(true);
    setError('');
    try {
      const response = await axios.get('/api/admin/plant-styles');
      setStyles(Array.isArray(response.data) ? response.data : []);
    } catch (err) {
      console.error('Error fetching plant styles:', err);
      setError('Failed to load plant styles');
      setStyles([]);
    } finally {
      setLoading(false);
    }
  };

  // Initial load
  useEffect(() => {
    fetchStyles();
  }, []);

  // Handle form input changes
  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    setFormError('');
  };

  // Reset form
  const resetForm = () => {
    setFormData({ displayName: '', description: '' });
    setEditingStyle(null);
    setShowForm(false);
    setFormError('');
  };

  // Handle form submit
  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');

    if (!formData.displayName || !formData.displayName.trim()) {
      setFormError('Plant style name is required');
      return;
    }

    setSaveLoading(true);
    try {
      if (editingStyle) {
        // Update existing style
        await axios.put(`/api/admin/plant-styles/${editingStyle._id}`, {
          displayName: formData.displayName.trim(),
          description: formData.description.trim()
        });
      } else {
        // Create new style
        await axios.post('/api/admin/plant-styles', {
          displayName: formData.displayName.trim(),
          description: formData.description.trim()
        });
      }

      // Refresh the list
      await fetchStyles();
      resetForm();
    } catch (err) {
      console.error('Error saving plant style:', err);
      const errorMsg = err.response?.data?.message || err.message || 'Failed to save plant style';
      setFormError(errorMsg);
    } finally {
      setSaveLoading(false);
    }
  };

  // Handle edit
  const handleEdit = (style) => {
    setEditingStyle(style);
    setFormData({
      displayName: style.displayName || '',
      description: style.description || ''
    });
    setShowForm(true);
  };

  // Handle delete
  const handleDelete = async (styleId, styleName) => {
    if (!window.confirm(`Delete "${styleName}"?`)) {
      return;
    }

    try {
      await axios.delete(`/api/admin/plant-styles/${styleId}`);
      // Refresh the list
      await fetchStyles();
    } catch (err) {
      console.error('Error deleting plant style:', err);
      const errorMsg = err.response?.data?.message || 'Failed to delete plant style';
      setError(errorMsg);
    }
  };

  // Filter styles based on search
  const filteredStyles = styles.filter(style =>
    (style.displayName && style.displayName.toLowerCase().includes(searchTerm.toLowerCase())) ||
    (style.description && style.description.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  return (
    <div className="plant-styles-container">
      {/* Header with Add Button */}
      <div className="styles-header">
        <div>
          <h2>Plant Styles</h2>
          <p>Manage plant styles that admins can add and product managers can use</p>
        </div>
        <button
          className="btn-add-style"
          onClick={() => {
            setEditingStyle(null);
            setFormData({ displayName: '', description: '' });
            setShowForm(true);
          }}
        >
          + Add Style
        </button>
      </div>

      {/* Error Message */}
      {error && (
        <div className="error-message">
          <span>⚠️</span>
          <p>{error}</p>
          <button className="error-close" onClick={() => setError('')}>✕</button>
        </div>
      )}

      {/* Search Bar */}
      {!loading && styles.length > 0 && (
        <div className="search-bar">
          <input
            type="text"
            placeholder="Search styles..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="search-input"
          />
          <span className="count-badge">{filteredStyles.length}</span>
        </div>
      )}

      {/* Content */}
      {loading ? (
        <div className="empty-state">
          <p>Loading styles...</p>
        </div>
      ) : filteredStyles.length === 0 ? (
        <div className="empty-state">
          <p className="empty-icon">🌱</p>
          <p>{searchTerm ? 'No styles match your search' : 'No styles yet'}</p>
          {!searchTerm && (
            <button className="btn-add-style" onClick={() => setShowForm(true)}>
              Create First Style
            </button>
          )}
        </div>
      ) : (
        <div className="styles-table">
          <div className="table-header">
            <div className="col-name">Name</div>
            <div className="col-desc">Description</div>
            <div className="col-date">Created</div>
            <div className="col-actions">Actions</div>
          </div>
          {filteredStyles.map(style => (
            <div key={style._id} className="table-row">
              <div className="col-name">
                <strong>{style.displayName}</strong>
              </div>
              <div className="col-desc">
                {style.description ? style.description : <em>No description</em>}
              </div>
              <div className="col-date">
                {new Date(style.createdAt).toLocaleDateString()}
              </div>
              <div className="col-actions">
                <button
                  className="btn-icon btn-edit"
                  onClick={() => handleEdit(style)}
                  title="Edit"
                >
                  ✏️
                </button>
                <button
                  className="btn-icon btn-delete"
                  onClick={() => handleDelete(style._id, style.displayName)}
                  title="Delete"
                >
                  🗑️
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal for Add/Edit */}
      {showForm && (
        <div className="modal-overlay">
          <div className="modal-box">
            <div className="modal-header">
              <h3>{editingStyle ? 'Edit Style' : 'Add New Style'}</h3>
              <button className="modal-close" onClick={resetForm}>✕</button>
            </div>

            {formError && (
              <div className="form-error-message">
                {formError}
              </div>
            )}

            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label>Style Name *</label>
                <input
                  type="text"
                  name="displayName"
                  value={formData.displayName}
                  onChange={handleInputChange}
                  placeholder="e.g., Formal Upright, Cascade"
                  autoFocus
                />
              </div>

              <div className="form-group">
                <label>Description</label>
                <textarea
                  name="description"
                  value={formData.description}
                  onChange={handleInputChange}
                  placeholder="Brief description..."
                  rows="3"
                />
              </div>

              <div className="modal-actions">
                <button type="button" className="btn-cancel" onClick={resetForm}>
                  Cancel
                </button>
                <button type="submit" className="btn-submit" disabled={saveLoading}>
                  {saveLoading ? 'Saving...' : 'Save'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

