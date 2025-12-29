import React, { useState, useEffect, useContext } from 'react';
import axios from '../utils/axiosConfig';
import { UserContext } from '../context/UserContext';
import './AdminServices.css';

function AdminServices() {
  const { user } = useContext(UserContext);
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    image_url: '',
    icon_url: '',
    order: 0,
    is_visible: true
  });
  const [uploadingImage, setUploadingImage] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Check token validity on mount
  useEffect(() => {
    const validateAdminToken = () => {
      const adminToken = localStorage.getItem('adminToken') || localStorage.getItem('token');
      if (!adminToken) {
        console.warn('No admin token found - redirecting to login');
        window.location.href = '/admin/login';
        return;
      }
      
      // Try to decode token (basic check)
      try {
        const parts = adminToken.split('.');
        if (parts.length !== 3) {
          console.warn('Invalid token format - clearing storage and redirecting');
          localStorage.removeItem('adminToken');
          localStorage.removeItem('token');
          window.location.href = '/admin/login';
          return;
        }
        const payload = JSON.parse(atob(parts[1]));
        console.log('Current token payload:', payload);
        if (!payload.isAdmin && !payload.id) {
          console.warn('Token does not have required claims - might be old token');
          console.log('Please log out and log back in to refresh your token');
        }
      } catch (e) {
        console.error('Failed to decode token:', e);
      }
    };
    
    validateAdminToken();
  }, []);

  // Fetch services
  useEffect(() => {
    fetchServices();
  }, []);

  const fetchServices = async () => {
    try {
      setLoading(true);
      // Always use adminToken for admin operations
      const adminToken = localStorage.getItem('adminToken');
      if (!adminToken) {
        console.warn('No admin token found - user may not be logged in');
        setError('Please log in to admin panel first');
        setServices([]);
        return;
      }
      console.log('Using adminToken for fetchServices');
      const res = await axios.get('/api/services/admin/list', { headers: { Authorization: `Bearer ${adminToken}` } });
      // Ensure res.data is an array
      const servicesData = Array.isArray(res.data) ? res.data : [];
      setServices(servicesData);
      setError(''); // Clear any previous errors
    } catch (err) {
      console.error('Error fetching services:', err.response?.data || err.message);
      const errorMsg = err.response?.data?.message || 'Failed to load services';
      setError(errorMsg);
      setServices([]); // Set empty array on error
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setUploadingImage(true);
      const data = new FormData();
      data.append('file', file);

      const res = await axios.post('/api/admin/upload', data, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      setFormData(prev => ({
        ...prev,
        image_url: res.data.secure_url || res.data.url,
        image_cloudinary_id: res.data.public_id
      }));
      setSuccess('Image uploaded successfully');
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      console.error('Error uploading image:', err);
      setError('Failed to upload image');
      setTimeout(() => setError(''), 3000);
    } finally {
      setUploadingImage(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    // Validation - handle undefined values
    const title = formData?.title?.trim() || '';
    const description = formData?.description?.trim() || '';
    const imageUrl = formData?.image_url?.trim() || '';

    if (!title || !description || !imageUrl) {
      setError('Title, description, and image are required');
      return;
    }

    try {
      setLoading(true);

      // Debug: log the form data being sent
      console.log('Submitting service:', {
        ...formData,
        is_visible: formData.is_visible,
        is_visible_type: typeof formData.is_visible
      });

      if (editingId) {
        // Update
        const adminToken = localStorage.getItem('adminToken');
        const res = await axios.put(`/api/services/${editingId}`, formData, { headers: { Authorization: `Bearer ${adminToken}` } });
        if (res.status < 200 || res.status >= 300) {
          throw new Error(res.data?.message || 'Failed to update service');
        }
        setServices(services.map(s => s._id === editingId ? res.data : s));
        setSuccess('Service updated successfully');
        // Refresh to get consistent server-side value including is_visible
        await fetchServices();
      } else {
        // Create
        const adminToken = localStorage.getItem('adminToken');
        const res = await axios.post('/api/services', formData, { headers: { Authorization: `Bearer ${adminToken}` } });
        if (res.status < 200 || res.status >= 300) {
          throw new Error(res.data?.message || 'Failed to create service');
        }
        setServices([...services, res.data].sort((a, b) => a.order - b.order));
        setSuccess('Service created successfully');
        // Refresh to ensure list reflects server
        await fetchServices();
      }

      // Reset form
      setFormData({
        title: '',
        description: '',
        image_url: '',
        icon_url: '',
        order: 0,
        is_visible: true
      });
      setEditingId(null);
      setShowForm(false);
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      console.error('Error saving service:', err);
      console.error('Response data:', err.response?.data);
      console.error('Status:', err.response?.status);
      
      // Provide specific error message based on response
      let errorMsg = 'Failed to save service';
      if (err.response?.status === 401) {
        errorMsg = 'Authentication failed - please log out and log back in to refresh your token';
        // Optionally redirect to login
        setTimeout(() => {
          window.location.href = '/admin/login';
        }, 2000);
      } else if (err.response?.status === 403) {
        errorMsg = 'Admin access required - your token may be outdated. Please log out and log back in.';
        setTimeout(() => {
          window.location.href = '/admin/login';
        }, 2000);
      } else if (err.response?.data?.message) {
        errorMsg = err.response.data.message;
      } else if (err.message) {
        errorMsg = err.message;
      }
      setError(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  // Toggle visibility quickly from admin list
  const handleToggleVisibility = async (serviceId, currentVisible) => {
    try {
      setLoading(true);
      const adminToken = localStorage.getItem('adminToken');
      const res = await axios.put(`/api/services/${serviceId}`, { is_visible: !currentVisible }, { headers: { Authorization: `Bearer ${adminToken}` } });
      if (res.status < 200 || res.status >= 300) {
        throw new Error(res.data?.message || 'Failed to update visibility');
      }
      // Replace with updated item
      setServices(s => s.map(item => item._id === serviceId ? res.data : item));
      setSuccess('Visibility updated');
      setTimeout(() => setSuccess(''), 2500);
    } catch (err) {
      console.error('Error toggling visibility:', err);
      setError('Failed to update visibility');
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (service) => {
    setFormData({
      title: service.title || '',
      description: service.description || '',
      image_url: service.image_url || '',
      icon_url: service.icon_url || '',
      order: service.order || 0,
      is_visible: service.is_visible !== undefined ? service.is_visible : true
    });
    setEditingId(service._id);
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this service?')) return;

    try {
      setLoading(true);
      const adminToken = localStorage.getItem('adminToken');
      if (!adminToken) {
        setError('Admin token not found - please log in again');
        setLoading(false);
        return;
      }
      
      const res = await axios.delete(`/api/services/${id}`, { 
        headers: { Authorization: `Bearer ${adminToken}` } 
      });
      
      // Verify the delete was successful
      if (res.status === 200) {
        setServices(services.filter(s => s._id !== id));
        setSuccess('Service deleted successfully');
        setTimeout(() => setSuccess(''), 3000);
      }
    } catch (err) {
      console.error('Error deleting service:', err);
      
      // Provide detailed error feedback
      let errorMsg = 'Failed to delete service';
      if (err.response?.status === 401) {
        errorMsg = 'Session expired - please log in again';
      } else if (err.response?.status === 403) {
        errorMsg = 'You do not have permission to delete this service';
      } else if (err.response?.status === 404) {
        errorMsg = 'Service not found';
        // Remove from UI even if server says it doesn't exist
        setServices(services.filter(s => s._id !== id));
      } else if (err.response?.data?.message) {
        errorMsg = err.response.data.message;
      } else if (err.message) {
        errorMsg = `Error: ${err.message}`;
      }
      
      setError(errorMsg);
      setTimeout(() => setError(''), 4000);
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    setFormData({
      title: '',
      description: '',
      image_url: '',
      icon_url: '',
      order: 0,
      is_visible: true
    });
    setEditingId(null);
    setShowForm(false);
  };

  const handleReorderServices = async (newServices) => {
    try {
      const adminToken = localStorage.getItem('adminToken');
      const res = await axios.put('/api/services/reorder/all', { services: newServices }, { headers: { Authorization: `Bearer ${adminToken}` } });
      const servicesData = Array.isArray(res.data) ? res.data : [];
      setServices(servicesData);
    } catch (err) {
      console.error('Error reordering services:', err);
      setError('Failed to reorder services');
    }
  };

  const moveService = (id, direction) => {
    const index = services.findIndex(s => s._id === id);
    if (index === -1) return;

    if (direction === 'up' && index > 0) {
      const newServices = [...services];
      [newServices[index], newServices[index - 1]] = [newServices[index - 1], newServices[index]];
      handleReorderServices(newServices);
    } else if (direction === 'down' && index < services.length - 1) {
      const newServices = [...services];
      [newServices[index], newServices[index + 1]] = [newServices[index + 1], newServices[index]];
      handleReorderServices(newServices);
    }
  };

  return (
    <div className="admin-services-container">
      <div className="services-header">
        <h2>Manage Services</h2>
        <button 
          className="btn btn-primary"
          onClick={() => setShowForm(!showForm)}
          disabled={loading}
        >
          {showForm ? 'Cancel' : '+ Add Service'}
        </button>
        
        <button
          className="btn btn-secondary"
          onClick={async () => {
            if (!window.confirm('Show all services? This will make every service visible on the homepage')) return;
            try {
              setLoading(true);
              const adminToken = localStorage.getItem('adminToken');
              const res = await axios.put('/api/services/visibility/all', { visible: true }, { headers: { Authorization: `Bearer ${adminToken}` } });
              if (res.status < 200 || res.status >= 300) throw new Error(res.data?.message || 'Failed to show all services');
              setSuccess('All services are now visible');
              await fetchServices();
              setTimeout(() => setSuccess(''), 3000);
            } catch (err) {
              console.error('Show all failed', err);
              setError(err.response?.data?.message || err.message || 'Failed to show all');
              setTimeout(() => setError(''), 3000);
            } finally {
              setLoading(false);
            }
          }}
          disabled={loading}
        >
          Show all
        </button>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      {showForm && (
        <div className="service-form-container">
          <form onSubmit={handleSubmit} className="service-form">
            <h3>{editingId ? 'Edit Service' : 'Create New Service'}</h3>

            <div className="form-group">
              <label htmlFor="title">Title *</label>
              <input
                id="title"
                type="text"
                name="title"
                value={formData.title}
                onChange={handleInputChange}
                placeholder="e.g., Bonsai Care"
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="description">Description *</label>
              <textarea
                id="description"
                name="description"
                value={formData.description}
                onChange={handleInputChange}
                placeholder="e.g., Expert maintenance and styling services."
                rows="3"
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="image">Service Image *</label>
              <div className="image-upload-wrapper">
                <input
                  id="image"
                  type="file"
                  accept="image/*"
                  onChange={handleImageUpload}
                  disabled={uploadingImage}
                />
                {uploadingImage && <span className="uploading">Uploading...</span>}
              </div>
              {formData.image_url && (
                <div className="image-preview">
                  <img src={formData.image_url} alt="Preview" />
                  <span className="image-url">{formData.image_url.substring(0, 50)}...</span>
                </div>
              )}
            </div>

            <div className="form-group">
              <label htmlFor="icon_url">Icon URL (Optional)</label>
              <input
                id="icon_url"
                type="text"
                name="icon_url"
                value={formData.icon_url}
                onChange={handleInputChange}
                placeholder="e.g., emoji or icon URL"
              />
            </div>

            <div className="form-row">
              <div className="form-group">
                <label htmlFor="order">Display Order</label>
                <input
                  id="order"
                  type="number"
                  name="order"
                  value={formData.order}
                  onChange={handleInputChange}
                  min="0"
                />
              </div>

              <div className="form-group checkbox">
                <label htmlFor="is_visible">
                  <input
                    id="is_visible"
                    type="checkbox"
                    name="is_visible"
                    checked={formData.is_visible}
                    onChange={handleInputChange}
                  />
                  Visible
                </label>
              </div>
            </div>

            <div className="form-actions">
              <button type="submit" className="btn btn-primary" disabled={loading || uploadingImage}>
                {loading ? 'Saving...' : editingId ? 'Update Service' : 'Create Service'}
              </button>
              <button type="button" className="btn btn-secondary" onClick={handleCancel}>
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {loading && !showForm ? (
        <div className="loading-spinner">Loading services...</div>
      ) : (
        <div className="services-grid">
          {services.length === 0 ? (
            <div className="no-services">
              <p>No services yet. Create your first service!</p>
            </div>
          ) : (
            services.map((service, index) => (
              <div key={service._id} className="service-card-admin">
                <div className="card-image">
                  <img 
                    src={service.image_url} 
                    alt={service.title}
                    onError={(e) => {
                      e.target.src = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 200"%3E%3Crect fill="%23e8f0e8" width="400" height="200"/%3E%3Ctext x="50%25" y="50%25" font-size="16" fill="%232c5530" text-anchor="middle" dy=".3em"%3ENo Image%3C/text%3E%3C/svg%3E';
                    }}
                  />
                  <div className="visibility-badge">
                    {service.is_visible ? '👁️ Visible' : '🚫 Hidden'}
                  </div>
                </div>

                <div className="card-content">
                  <h3>{service.title}</h3>
                  <p>{service.description}</p>
                  <div className="card-meta">
                    <span className="order-badge">Order: {service.order}</span>
                  </div>
                </div>

                <div className="card-actions">
                  <div className="reorder-buttons">
                    <button
                      className="btn btn-sm"
                      onClick={() => moveService(service._id, 'up')}
                      disabled={index === 0 || loading}
                      title="Move up"
                    >
                      ⬆️
                    </button>
                    <button
                      className="btn btn-sm"
                      onClick={() => moveService(service._id, 'down')}
                      disabled={index === services.length - 1 || loading}
                      title="Move down"
                    >
                      ⬇️
                    </button>
                  </div>
                  <div className="action-buttons">
                    <button
                      className="btn btn-edit"
                      onClick={() => handleEdit(service)}
                      disabled={loading}
                    >
                      ✏️ Edit
                    </button>
                    <button
                      className="btn btn-visibility"
                      onClick={() => handleToggleVisibility(service._id, service.is_visible)}
                      disabled={loading}
                      title={service.is_visible ? 'Hide service' : 'Show service'}
                    >
                      {service.is_visible ? 'Hide' : 'Show'}
                    </button>
                    <button
                      className="btn btn-delete"
                      onClick={() => handleDelete(service._id)}
                      disabled={loading}
                    >
                      🗑️ Delete
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}

export default AdminServices;
