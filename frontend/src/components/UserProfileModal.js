
import React, { useState, useContext } from 'react';
import { UserContext } from '../context/UserContext';
import imageUploadService from '../services/imageUploadService';
import './UserProfileModal.css';

const UserProfileModal = ({ onClose }) => {
  const { user, updateProfile } = useContext(UserContext);
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState({
    name: user?.name || '',
    email: user?.email || '',
    phone: user?.phone || '',
    address: user?.address || '',
    profilePhoto: user?.profilePhoto || ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handlePhotoChange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    try {
      setLoading(true);
      setError('');

      // Validate file
      const validation = imageUploadService.validateImage(file);
      if (!validation.isValid) {
        setError(validation.error);
        setLoading(false);
        return;
      }

      // Upload photo
      const result = await imageUploadService.uploadProfilePhoto(file);
      
      // Update form data with new photo URL
      setFormData(prev => ({ 
        ...prev, 
        profilePhoto: result.url
      }));
    } catch (err) {
      setError(err.message || 'Failed to upload photo');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
  await updateProfile(formData);
      setIsEditing(false);
    } catch (err) {
      setError(err.message || 'Failed to update profile');
    } finally {
      setLoading(false);
    }
  };


  return (
    <div className="profile-modal">
      <div className="profile-modal-content">
        <button className="close-btn" onClick={onClose}>×</button>
        
        <div className="profile-header">
          <div className="profile-photo-container">
            <img 
              src={formData.profilePhoto || `https://ui-avatars.com/api/?name=${encodeURIComponent(formData.name)}&background=2c5530&color=fff`} 
              alt="Profile" 
              className="profile-photo"
            />
            {isEditing && (
              <label className="photo-upload-label">
                <input
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoChange}
                  style={{ display: 'none' }}
                />
                <i className="fas fa-camera"></i>
              </label>
            )}
          </div>
          
          {!isEditing ? (
            <div className="profile-info">
              <h2>{user.name}</h2>
              <p>{user.email}</p>
              <button 
                className="edit-btn"
                onClick={() => setIsEditing(true)}
              >
                Edit Profile
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="profile-form">
              {error && <div className="error-message">{error}</div>}
              
              <div className="form-group">
                <label>Name</label>
                <input
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleInputChange}
                  required
                />
              </div>

              <div className="form-group">
                <label>Email</label>
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleInputChange}
                  required
                />
              </div>

              <div className="form-group">
                <label>Phone</label>
                <input
                  type="tel"
                  name="phone"
                  value={formData.phone}
                  onChange={handleInputChange}
                />
              </div>

              <div className="form-group">
                <label>Address</label>
                <textarea
                  name="address"
                  value={formData.address}
                  onChange={handleInputChange}
                  rows="3"
                />
              </div>

              <div className="form-actions">
                <button 
                  type="submit" 
                  className="save-btn"
                  disabled={loading}
                >
                  {loading ? 'Saving...' : 'Save Changes'}
                </button>
                <button 
                  type="button" 
                  className="cancel-btn"
                  onClick={() => setIsEditing(false)}
                >
                  Cancel
                </button>
              </div>
            </form>
          )}
        </div>

        {/* Footer intentionally left empty (no account deletion option) */}
      </div>
    </div>
  );
};

export default UserProfileModal;
