import React, { useState, useEffect } from 'react';
import axios from '../../utils/axiosConfig';
import '../styles/AdminCustomers.css';

function AdminManagement() {
  const [admins, setAdmins] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newAdminEmail, setNewAdminEmail] = useState('');
  const [newAdminName, setNewAdminName] = useState('');
  const [creatingAdmin, setCreatingAdmin] = useState(false);

  // Fetch admins on mount
  useEffect(() => {
    const token = localStorage.getItem('adminToken');
    console.log('AdminManagement mounted, token exists:', !!token);
    if (token) {
      fetchAdmins();
    } else {
      setError('Not authenticated - admin token missing');
      setLoading(false);
    }
  }, []);

  const fetchAdmins = async () => {
    try {
      setLoading(true);
      console.log('📥 Fetching admin list...');
      const response = await axios.get('/api/admin/list-admins');
      console.log('✅ List admins response:', response);
      console.log('👥 Admins data:', response.data.admins);
      
      if (response.data && response.data.admins) {
        setAdmins(response.data.admins);
        console.log(`📊 Found ${response.data.admins.length} admin(s)`);
      } else {
        setAdmins([]);
        console.warn('⚠️ No admins data in response');
      }
      setError('');
    } catch (err) {
      console.error('❌ Error fetching admins:', err);
      console.error('Error response:', err.response);
      
      // Provide detailed error message
      let errorMsg = 'Failed to load admins';
      if (err.response?.data?.error) {
        errorMsg = err.response.data.error;
      } else if (err.response?.status === 401) {
        errorMsg = 'Not authenticated - please log in again';
      } else if (err.response?.status === 403) {
        errorMsg = 'Admin access required';
      } else if (err.message === 'Network Error') {
        errorMsg = 'Network error - please check backend connection';
      }
      
      setError(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateAdmin = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!newAdminEmail || !newAdminName) {
      setError('Please fill in all fields');
      return;
    }

    // Validate email
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(newAdminEmail)) {
      setError('Please enter a valid email address');
      return;
    }

    setCreatingAdmin(true);

    try {
      console.log('Creating admin with email:', newAdminEmail, 'name:', newAdminName);
      const response = await axios.post('/api/admin/create-admin', {
        email: newAdminEmail,
        name: newAdminName
      });

      console.log('Admin created response:', response.data);
      
      // Check if request was successful
      if (response.status === 201) {
        const successMsg = response.data.message || 'Admin created successfully!';
        setSuccess(successMsg);
        
        // Log if email was sent
        if (response.data.emailSent === false) {
          console.warn('⚠️ Email could not be sent. Temporary password:', response.data.tempPassword);
          setError('⚠️ Admin created but email could not be sent. Temporary password: ' + response.data.tempPassword);
        }
        
        setNewAdminEmail('');
        setNewAdminName('');
        setShowCreateForm(false);

        // Refresh admin list after a short delay to ensure database is updated
        setTimeout(() => {
          console.log('Refreshing admin list after create...');
          fetchAdmins();
        }, 500);

        setTimeout(() => {
          setSuccess('');
        }, 5000);
      } else {
        // Handle non-201 responses
        setError(response.data?.error || response.data?.message || 'Failed to create admin account');
        console.error('Create admin response error:', response.data);
      }
    } catch (err) {
      console.error('Create admin error:', err.response?.data);
      console.error('Full error:', err);
      
      // More detailed error handling
      if (err.response?.data?.error) {
        setError(err.response.data.error);
      } else if (err.response?.data?.message) {
        setError(err.response.data.message);
      } else if (err.message) {
        setError('Error: ' + err.message);
      } else {
        setError('Failed to create admin account. Please check the console for details.');
      }
    } finally {
      setCreatingAdmin(false);
    }
  };

  if (loading) {
    return (
      <div className="admin-customers-loading">
        <div className="loading-spinner"></div>
        <p>Loading admins...</p>
      </div>
    );
  }

  return (
    <div className="admin-customers">
      {/* Header */}
      <div className="customers-header">
        <h1 className="customers-title">Admin Management</h1>
        <p className="customers-subtitle">Create and manage admin accounts</p>
      </div>

      {/* Success/Error Messages */}
      {success && (
        <div style={{
          background: '#d4edda',
          border: '1px solid #c3e6cb',
          color: '#155724',
          padding: '12px 16px',
          borderRadius: '8px',
          marginBottom: '24px'
        }}>
          ✅ {success}
        </div>
      )}

      {error && (
        <div style={{
          background: '#f8d7da',
          border: '1px solid #f5c6cb',
          color: '#721c24',
          padding: '12px 16px',
          borderRadius: '8px',
          marginBottom: '24px'
        }}>
          ❌ {error}
        </div>
      )}

      {/* Create Admin Form */}
      {!showCreateForm ? (
        <button
          className="btn btn-primary"
          style={{ marginBottom: '24px' }}
          onClick={() => setShowCreateForm(true)}
        >
          + Create New Admin
        </button>
      ) : (
        <div className="content-section" style={{ marginBottom: '24px' }}>
          <div className="modal-header">
            <h3 style={{ margin: 0 }}>Create New Admin Account</h3>
          </div>
          <form onSubmit={handleCreateAdmin} className="modal-body">
            <div className="form-group">
              <label className="form-label">Admin Email</label>
              <input
                className="form-control"
                type="email"
                value={newAdminEmail}
                onChange={e => setNewAdminEmail(e.target.value)}
                placeholder="newadmin@example.com"
                autoFocus
              />
            </div>
            <div className="form-group">
              <label className="form-label">Admin Name</label>
              <input
                className="form-control"
                type="text"
                value={newAdminName}
                onChange={e => setNewAdminName(e.target.value)}
                placeholder="Enter admin name"
              />
            </div>
            <p style={{ fontSize: '0.9rem', color: '#666', marginTop: '1rem', marginBottom: '1rem' }}>
              ℹ️ A temporary password will be auto-generated and sent to the admin's email. They will be required to change it upon first login.
            </p>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button
                className="btn btn-primary"
                style={{ flex: 1 }}
                type="submit"
                disabled={creatingAdmin}
              >
                {creatingAdmin ? 'Creating...' : 'Create Admin'}
              </button>
              <button
                className="btn"
                style={{ flex: 1, background: '#e9ecef', color: '#333' }}
                type="button"
                onClick={() => {
                  setShowCreateForm(false);
                  setNewAdminEmail('');
                  setNewAdminName('');
                  setError('');
                }}
                disabled={creatingAdmin}
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Admins List */}
      {admins.length > 0 ? (
        <div className="content-section" style={{ marginBottom: '24px' }}>
          <h3 style={{ marginTop: 0 }}>Admin Accounts ({admins.length})</h3>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ background: '#f0f4ff', borderBottom: '2px solid #e5e7eb' }}>
                  <th style={{ padding: '12px', textAlign: 'left', fontSize: '0.85rem', fontWeight: '600', color: '#374151' }}>Name</th>
                  <th style={{ padding: '12px', textAlign: 'left', fontSize: '0.85rem', fontWeight: '600', color: '#374151' }}>Email</th>
                  <th style={{ padding: '12px', textAlign: 'left', fontSize: '0.85rem', fontWeight: '600', color: '#374151' }}>Verified</th>
                  <th style={{ padding: '12px', textAlign: 'left', fontSize: '0.85rem', fontWeight: '600', color: '#374151' }}>Created</th>
                </tr>
              </thead>
              <tbody>
                {admins.map(admin => (
                  <tr key={admin._id} style={{ borderBottom: '1px solid #e5e7eb' }}>
                    <td style={{ padding: '12px', color: '#1f2937' }}>{admin.name}</td>
                    <td style={{ padding: '12px', color: '#6b7280' }}>{admin.email}</td>
                    <td style={{ padding: '12px', color: '#6b7280' }}>
                      {admin.emailVerified ? (
                        <span style={{ 
                          display: 'inline-block',
                          padding: '4px 12px',
                          background: '#d4edda',
                          border: '1px solid #c3e6cb',
                          color: '#155724',
                          borderRadius: '4px',
                          fontSize: '0.85rem',
                          fontWeight: '500'
                        }}>
                          ✓ Verified
                        </span>
                      ) : (
                        <span style={{ 
                          display: 'inline-block',
                          padding: '4px 12px',
                          background: '#fff3cd',
                          border: '1px solid #ffc107',
                          color: '#856404',
                          borderRadius: '4px',
                          fontSize: '0.85rem',
                          fontWeight: '500'
                        }}>
                          ⏳ Pending
                        </span>
                      )}
                    </td>
                    <td style={{ padding: '12px', color: '#6b7280', fontSize: '0.9rem' }}>
                      {new Date(admin.createdAt).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric'
                      })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="content-section" style={{ background: '#f9fafb', textAlign: 'center', padding: '24px' }}>
          <p style={{ color: '#9ca3af', marginBottom: 0 }}>No admin accounts created yet</p>
        </div>
      )}

      {/* Info Box */}
      <div className="content-section" style={{ background: '#f0f9ff', border: '1px solid #bde4ff' }}>
        <h4 style={{ marginTop: 0, color: '#0c63e4' }}>How It Works</h4>
        <ol style={{ margin: 0, paddingLeft: '20px', color: '#666' }}>
          <li>Click "Create New Admin" button above</li>
          <li>Enter the new admin's email and name</li>
          <li>A temporary password is auto-generated</li>
          <li>Welcome email is sent to the new admin with their temporary password</li>
          <li>New admin logs in with email and temporary password</li>
          <li>New admin must change their password in Settings tab</li>
        </ol>
      </div>
    </div>
  );
}

export default AdminManagement;
