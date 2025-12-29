import React, { useState, useEffect } from 'react';
import axios from '../utils/axiosConfig';
import io from 'socket.io-client';
import './AboutUsManagement.css';

export default function AboutUsManagement() {
  const [aboutData, setAboutData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [activeTab, setActiveTab] = useState('team');
  
  // Team member form
  const [newMember, setNewMember] = useState({
    name: '',
    role: '',
    bio: '',
    image: null,
    previewUrl: null
  });

  const [editingMember, setEditingMember] = useState(null);

  // Mission & Vision form
  const [missionVision, setMissionVision] = useState({
    mission: '',
    vision: ''
  });

  // Contact info form
  const [contactInfo, setContactInfo] = useState({
    email: '',
    phone: '',
    address: ''
  });

  // Values form
  const [values, setValues] = useState([]);

  // Stats form
  const [stats, setStats] = useState([]);

  // Hero section form
  const [heroSection, setHeroSection] = useState({
    title: '',
    subtitle: '',
    heroImage: null,
    previewUrl: null,
    existingImageUrl: null
  });

  const iconOptions = ['Heart', 'Sprout', 'Award', 'Users'];

  // Socket.io setup
  useEffect(() => {
    const socket = io(process.env.REACT_APP_SOCKET_URL || 'http://localhost:5000', {
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      reconnectionAttempts: 5
    });

    socket.on('aboutUsUpdated', (data) => {
      console.log('AboutUs updated via Socket.io:', data);
      fetchAboutData();
    });

    return () => socket.disconnect();
  }, []);

  // Fetch AboutUs data
  const fetchAboutData = async () => {
    try {
      setLoading(true);
      const response = await axios.get('/api/aboutus');
      setAboutData(response.data);
      
      // Set form values
      if (response.data.missionVision) {
        setMissionVision({
          mission: response.data.missionVision.mission?.content || '',
          vision: response.data.missionVision.vision?.content || ''
        });
      }
      
      if (response.data.contactInfo) {
        setContactInfo(response.data.contactInfo);
      }
      
      if (response.data.values) {
        setValues(response.data.values);
      }
      
      if (response.data.stats) {
        setStats(response.data.stats);
      }

      if (response.data.heroSection) {
        setHeroSection({
          title: response.data.heroSection.title || '',
          subtitle: response.data.heroSection.subtitle || '',
          heroImage: null,
          previewUrl: null,
          existingImageUrl: response.data.heroSection.heroImage?.url || null
        });
      }

      setError(null);
    } catch (err) {
      console.error('Error fetching AboutUs data:', err);
      setError('Failed to load AboutUs content');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAboutData();
  }, []);

  // Handle team member image upload
  const handleImageUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setNewMember(prev => ({
          ...prev,
          image: file,
          previewUrl: reader.result
        }));
      };
      reader.readAsDataURL(file);
    }
  };

  // Add team member
  const handleAddTeamMember = async (e) => {
    e.preventDefault();
    
    if (!newMember.name || !newMember.role || !newMember.bio || !newMember.image) {
      setError('All fields are required');
      return;
    }

    try {
      const formData = new FormData();
      formData.append('name', newMember.name);
      formData.append('role', newMember.role);
      formData.append('bio', newMember.bio);
      formData.append('image', newMember.image);

      await axios.post('/api/admin/aboutus/team-members', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      setSuccess('Team member added successfully');
      setNewMember({ name: '', role: '', bio: '', image: null, previewUrl: null });
      fetchAboutData();
      setTimeout(() => setSuccess(null), 3000);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to add team member');
    }
  };

  // Update team member
  const handleUpdateTeamMember = async (e) => {
    e.preventDefault();
    
    if (!editingMember.name || !editingMember.role || !editingMember.bio) {
      setError('Name, role, and bio are required');
      return;
    }

    try {
      const formData = new FormData();
      formData.append('name', editingMember.name);
      formData.append('role', editingMember.role);
      formData.append('bio', editingMember.bio);
      
      if (editingMember.newImage) {
        formData.append('image', editingMember.newImage);
      }

      await axios.put(`/api/admin/aboutus/team-members/${editingMember._id}`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      setSuccess('Team member updated successfully');
      setEditingMember(null);
      fetchAboutData();
      setTimeout(() => setSuccess(null), 3000);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to update team member');
    }
  };

  // Delete team member
  const handleDeleteTeamMember = async (memberId) => {
    if (!window.confirm('Are you sure you want to delete this team member?')) return;

    try {
      await axios.delete(`/api/admin/aboutus/team-members/${memberId}`);
      setSuccess('Team member deleted successfully');
      fetchAboutData();
      setTimeout(() => setSuccess(null), 3000);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to delete team member');
    }
  };

  // Handle hero image upload
  const handleHeroImageUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setHeroSection(prev => ({
          ...prev,
          heroImage: file,
          previewUrl: reader.result
        }));
      };
      reader.readAsDataURL(file);
    }
  };

  // Update hero section
  const handleUpdateHeroSection = async (e) => {
    e.preventDefault();
    
    if (!heroSection.title || !heroSection.subtitle) {
      setError('Title and subtitle are required');
      return;
    }

    try {
      const formData = new FormData();
      formData.append('title', heroSection.title);
      formData.append('subtitle', heroSection.subtitle);
      
      if (heroSection.heroImage) {
        formData.append('heroImage', heroSection.heroImage);
        console.log('Uploading image file:', heroSection.heroImage.name, heroSection.heroImage.size);
      }

      console.log('Updating hero section with data:', { title: heroSection.title, subtitle: heroSection.subtitle });
      const response = await axios.put('/api/admin/aboutus/hero-section', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      console.log('Hero section update response:', response.data);
      setSuccess('Hero section updated successfully');
      setHeroSection(prev => ({
        ...prev,
        heroImage: null,
        previewUrl: null
      }));
      fetchAboutData();
      setTimeout(() => setSuccess(null), 3000);
    } catch (err) {
      console.error('Error updating hero section:', err);
      setError(err.response?.data?.error || 'Failed to update hero section');
    }
  };

  // Update mission & vision
  const handleUpdateMissionVision = async (e) => {
    e.preventDefault();
    
    if (!missionVision.mission || !missionVision.vision) {
      setError('Both mission and vision are required');
      return;
    }

    try {
      await axios.put('/api/admin/aboutus/mission-vision', missionVision);
      setSuccess('Mission and vision updated successfully');
      fetchAboutData();
      setTimeout(() => setSuccess(null), 3000);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to update mission and vision');
    }
  };

  // Update contact info
  const handleUpdateContactInfo = async (e) => {
    e.preventDefault();
    
    if (!contactInfo.email || !contactInfo.phone || !contactInfo.address) {
      setError('All contact fields are required');
      return;
    }

    try {
      await axios.put('/api/admin/aboutus/contact-info', contactInfo);
      setSuccess('Contact information updated successfully');
      fetchAboutData();
      setTimeout(() => setSuccess(null), 3000);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to update contact info');
    }
  };

  // Update values
  const handleUpdateValues = async (e) => {
    e.preventDefault();
    
    if (values.length === 0) {
      setError('At least one value is required');
      return;
    }

    try {
      await axios.put('/api/admin/aboutus/values', { values });
      setSuccess('Values updated successfully');
      fetchAboutData();
      setTimeout(() => setSuccess(null), 3000);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to update values');
    }
  };

  // Update stats
  const handleUpdateStats = async (e) => {
    e.preventDefault();
    
    if (stats.length === 0) {
      setError('At least one stat is required');
      return;
    }

    try {
      await axios.put('/api/admin/aboutus/stats', { stats });
      setSuccess('Stats updated successfully');
      fetchAboutData();
      setTimeout(() => setSuccess(null), 3000);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to update stats');
    }
  };

  // Update value
  const updateValue = (index, field, value) => {
    const newValues = [...values];
    newValues[index] = { ...newValues[index], [field]: value };
    setValues(newValues);
  };

  // Add value
  const addValue = () => {
    setValues([...values, { title: '', description: '', icon: 'Heart', order: values.length }]);
  };

  // Remove value
  const removeValue = (index) => {
    setValues(values.filter((_, i) => i !== index));
  };

  // Update stat
  const updateStat = (index, field, value) => {
    const newStats = [...stats];
    newStats[index] = { ...newStats[index], [field]: value };
    setStats(newStats);
  };

  // Add stat
  const addStat = () => {
    setStats([...stats, { number: '', label: '', order: stats.length }]);
  };

  // Remove stat
  const removeStat = (index) => {
    setStats(stats.filter((_, i) => i !== index));
  };

  if (loading) {
    return <div className="admin-container">Loading...</div>;
  }

  return (
    <div className="aboutus-management">
      <div className="management-header">
        <h2>AboutUs Management</h2>
        <div className="tab-buttons">
          <button 
            className={`tab-btn ${activeTab === 'hero' ? 'active' : ''}`}
            onClick={() => setActiveTab('hero')}
          >
            🖼️ Hero Section
          </button>
          <button 
            className={`tab-btn ${activeTab === 'team' ? 'active' : ''}`}
            onClick={() => setActiveTab('team')}
          >
            👥 Team Members
          </button>
          <button 
            className={`tab-btn ${activeTab === 'mission' ? 'active' : ''}`}
            onClick={() => setActiveTab('mission')}
          >
            🎯 Mission & Vision
          </button>
          <button 
            className={`tab-btn ${activeTab === 'contact' ? 'active' : ''}`}
            onClick={() => setActiveTab('contact')}
          >
            📧 Contact Info
          </button>
          <button 
            className={`tab-btn ${activeTab === 'values' ? 'active' : ''}`}
            onClick={() => setActiveTab('values')}
          >
            ✨ Values
          </button>
          <button 
            className={`tab-btn ${activeTab === 'stats' ? 'active' : ''}`}
            onClick={() => setActiveTab('stats')}
          >
            📊 Statistics
          </button>
        </div>
      </div>

      {error && <div className="error-message">{error}</div>}
      {success && <div className="success-message">{success}</div>}

      {/* Hero Section Tab */}
      {activeTab === 'hero' && (
        <div className="tab-content">
          <div className="form-section">
            <h3>Hero Section Management</h3>
            <form onSubmit={handleUpdateHeroSection} className="form-group">
              <div className="form-field">
                <label>Title</label>
                <input
                  type="text"
                  value={heroSection.title}
                  onChange={(e) => setHeroSection(prev => ({ ...prev, title: e.target.value }))}
                  placeholder="Hero title"
                />
              </div>

              <div className="form-field">
                <label>Subtitle</label>
                <input
                  type="text"
                  value={heroSection.subtitle}
                  onChange={(e) => setHeroSection(prev => ({ ...prev, subtitle: e.target.value }))}
                  placeholder="Hero subtitle"
                />
              </div>

              <div className="form-field">
                <label>Hero Background Image</label>
                <div className="image-upload-container">
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleHeroImageUpload}
                    id="hero-image-input"
                    className="file-input"
                  />
                  <label htmlFor="hero-image-input" className="file-label">
                    Choose Image
                  </label>
                </div>
                
                {heroSection.previewUrl && (
                  <div className="image-preview">
                    <p>New Image Preview:</p>
                    <img src={heroSection.previewUrl} alt="Hero preview" />
                  </div>
                )}

                {heroSection.existingImageUrl && !heroSection.previewUrl && (
                  <div className="image-preview">
                    <p>Current Image:</p>
                    <img src={heroSection.existingImageUrl} alt="Current hero" />
                  </div>
                )}
              </div>

              <button type="submit" className="submit-btn">Update Hero Section</button>
            </form>
          </div>
        </div>
      )}

      {/* Team Members Tab */}
      {activeTab === 'team' && (
        <div className="tab-content">
          <div className="form-section">
            <h3>{editingMember ? 'Edit Team Member' : 'Add New Team Member'}</h3>
            <form onSubmit={editingMember ? handleUpdateTeamMember : handleAddTeamMember}>
              <div className="form-row">
                <div className="form-group">
                  <label>Name</label>
                  <input
                    type="text"
                    value={editingMember ? editingMember.name : newMember.name}
                    onChange={(e) => editingMember 
                      ? setEditingMember({...editingMember, name: e.target.value})
                      : setNewMember({...newMember, name: e.target.value})
                    }
                    placeholder="Team member name"
                  />
                </div>
                <div className="form-group">
                  <label>Role</label>
                  <input
                    type="text"
                    value={editingMember ? editingMember.role : newMember.role}
                    onChange={(e) => editingMember 
                      ? setEditingMember({...editingMember, role: e.target.value})
                      : setNewMember({...newMember, role: e.target.value})
                    }
                    placeholder="Job title/role"
                  />
                </div>
              </div>

              <div className="form-group">
                <label>Biography</label>
                <textarea
                  value={editingMember ? editingMember.bio : newMember.bio}
                  onChange={(e) => editingMember 
                    ? setEditingMember({...editingMember, bio: e.target.value})
                    : setNewMember({...newMember, bio: e.target.value})
                  }
                  placeholder="Short bio"
                  rows="3"
                />
              </div>

              <div className="form-group">
                <label>Profile Image</label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => {
                    const file = e.target.files[0];
                    if (file) {
                      const reader = new FileReader();
                      reader.onloadend = () => {
                        if (editingMember) {
                          setEditingMember({
                            ...editingMember,
                            newImage: file,
                            previewUrl: reader.result
                          });
                        } else {
                          setNewMember(prev => ({
                            ...prev,
                            image: file,
                            previewUrl: reader.result
                          }));
                        }
                      };
                      reader.readAsDataURL(file);
                    }
                  }}
                />
                {(editingMember?.previewUrl || newMember.previewUrl) && (
                  <div className="image-preview">
                    <img src={editingMember?.previewUrl || newMember.previewUrl} alt="Preview" />
                  </div>
                )}
              </div>

              <div className="form-actions">
                <button type="submit" className="btn-primary">
                  {editingMember ? 'Update Member' : 'Add Member'}
                </button>
                {editingMember && (
                  <button 
                    type="button" 
                    className="btn-secondary"
                    onClick={() => setEditingMember(null)}
                  >
                    Cancel
                  </button>
                )}
              </div>
            </form>
          </div>

          <div className="list-section">
            <h3>Team Members</h3>
            {aboutData?.teamMembers?.length > 0 ? (
              <div className="team-grid">
                {aboutData.teamMembers.map((member) => (
                  <div key={member._id} className="team-card">
                    <img src={member.image?.url} alt={member.name} />
                    <h4>{member.name}</h4>
                    <p className="role">{member.role}</p>
                    <p className="bio">{member.bio}</p>
                    <div className="card-actions">
                      <button 
                        className="btn-edit"
                        onClick={() => setEditingMember(member)}
                      >
                        Edit
                      </button>
                      <button 
                        className="btn-delete"
                        onClick={() => handleDeleteTeamMember(member._id)}
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="empty-state">No team members yet. Add one above!</p>
            )}
          </div>
        </div>
      )}

      {/* Mission & Vision Tab */}
      {activeTab === 'mission' && (
        <div className="tab-content">
          <form onSubmit={handleUpdateMissionVision} className="form-section">
            <h3>Mission & Vision</h3>
            
            <div className="form-group">
              <label>Mission Statement</label>
              <textarea
                value={missionVision.mission}
                onChange={(e) => setMissionVision({...missionVision, mission: e.target.value})}
                placeholder="Our mission is..."
                rows="5"
              />
            </div>

            <div className="form-group">
              <label>Vision Statement</label>
              <textarea
                value={missionVision.vision}
                onChange={(e) => setMissionVision({...missionVision, vision: e.target.value})}
                placeholder="Our vision is..."
                rows="5"
              />
            </div>

            <button type="submit" className="btn-primary">Save Mission & Vision</button>
          </form>
        </div>
      )}

      {/* Contact Info Tab */}
      {activeTab === 'contact' && (
        <div className="tab-content">
          <form onSubmit={handleUpdateContactInfo} className="form-section">
            <h3>Contact Information</h3>
            
            <div className="form-row">
              <div className="form-group">
                <label>Email</label>
                <input
                  type="email"
                  value={contactInfo.email}
                  onChange={(e) => setContactInfo({...contactInfo, email: e.target.value})}
                  placeholder="contact@example.com"
                />
              </div>
              <div className="form-group">
                <label>Phone</label>
                <input
                  type="tel"
                  value={contactInfo.phone}
                  onChange={(e) => setContactInfo({...contactInfo, phone: e.target.value})}
                  placeholder="+1 (555) 123-4567"
                />
              </div>
            </div>

            <div className="form-group">
              <label>Address</label>
              <input
                type="text"
                value={contactInfo.address}
                onChange={(e) => setContactInfo({...contactInfo, address: e.target.value})}
                placeholder="City, State, Country"
              />
            </div>

            <button type="submit" className="btn-primary">Save Contact Info</button>
          </form>
        </div>
      )}

      {/* Values Tab */}
      {activeTab === 'values' && (
        <div className="tab-content">
          <form onSubmit={handleUpdateValues} className="form-section">
            <h3>Core Values</h3>
            
            {values.map((value, index) => (
              <div key={index} className="value-card">
                <div className="form-row">
                  <div className="form-group">
                    <label>Title</label>
                    <input
                      type="text"
                      value={value.title}
                      onChange={(e) => updateValue(index, 'title', e.target.value)}
                      placeholder="Value title"
                    />
                  </div>
                  <div className="form-group">
                    <label>Icon</label>
                    <select
                      value={value.icon}
                      onChange={(e) => updateValue(index, 'icon', e.target.value)}
                    >
                      {iconOptions.map(icon => (
                        <option key={icon} value={icon}>{icon}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="form-group">
                  <label>Description</label>
                  <textarea
                    value={value.description}
                    onChange={(e) => updateValue(index, 'description', e.target.value)}
                    placeholder="Value description"
                    rows="2"
                  />
                </div>

                <button 
                  type="button" 
                  className="btn-delete-inline"
                  onClick={() => removeValue(index)}
                >
                  Remove Value
                </button>
              </div>
            ))}

            <button 
              type="button" 
              className="btn-secondary"
              onClick={addValue}
            >
              + Add Value
            </button>

            <button type="submit" className="btn-primary">Save Values</button>
          </form>
        </div>
      )}

      {/* Stats Tab */}
      {activeTab === 'stats' && (
        <div className="tab-content">
          <form onSubmit={handleUpdateStats} className="form-section">
            <h3>Statistics</h3>
            
            {stats.map((stat, index) => (
              <div key={index} className="stat-card">
                <div className="form-row">
                  <div className="form-group">
                    <label>Number/Value</label>
                    <input
                      type="text"
                      value={stat.number}
                      onChange={(e) => updateStat(index, 'number', e.target.value)}
                      placeholder="15K+"
                    />
                  </div>
                  <div className="form-group">
                    <label>Label</label>
                    <input
                      type="text"
                      value={stat.label}
                      onChange={(e) => updateStat(index, 'label', e.target.value)}
                      placeholder="Trees Cultivated"
                    />
                  </div>
                </div>

                <button 
                  type="button" 
                  className="btn-delete-inline"
                  onClick={() => removeStat(index)}
                >
                  Remove Stat
                </button>
              </div>
            ))}

            <button 
              type="button" 
              className="btn-secondary"
              onClick={addStat}
            >
              + Add Stat
            </button>

            <button type="submit" className="btn-primary">Save Statistics</button>
          </form>
        </div>
      )}
    </div>
  );
}
