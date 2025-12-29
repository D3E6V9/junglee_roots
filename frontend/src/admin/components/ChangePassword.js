import React, { useState, useContext } from 'react';
import { AdminAuthContext } from '../../context/AdminAuthContext';
import axios from '../../utils/axiosConfig';
import '../styles/AdminCustomers.css'; // Reusing styles

function ChangePassword() {
  const { adminUser } = useContext(AdminAuthContext);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);
  const [showForm, setShowForm] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!currentPassword || !newPassword || !confirmPassword) {
      setError('Please fill in all fields');
      return;
    }

    if (newPassword !== confirmPassword) {
      setError('New passwords do not match');
      return;
    }

    if (newPassword.length < 8) {
      setError('Password must be at least 8 characters long');
      return;
    }

    if (currentPassword === newPassword) {
      setError('New password cannot be the same as current password');
      return;
    }

    setLoading(true);

    try {
      const response = await axios.post('/api/admin/change-password', {
        currentPassword,
        newPassword
      });

      setSuccess('Password changed successfully!');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setTimeout(() => {
        setShowForm(false);
        setSuccess('');
      }, 2000);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to change password');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ maxWidth: 500, margin: '0 auto' }}>
      <div className="content-section">
        <div className="modal-header">
          <h2 className="modal-title">Account Settings</h2>
        </div>
        <div className="modal-body">
          {!showForm ? (
            <>
              <div style={{ marginBottom: '1rem' }}>
                <p style={{ color: '#666', marginBottom: '0.5rem' }}>
                  <strong>Email:</strong> {adminUser?.email}
                </p>
                <p style={{ color: '#666', marginBottom: '1rem' }}>
                  <strong>Name:</strong> {adminUser?.name}
                </p>
              </div>
              <button
                className="btn btn-primary"
                style={{ width: '100%' }}
                onClick={() => setShowForm(true)}
              >
                Change Password
              </button>
            </>
          ) : (
            <>
              <form onSubmit={handleSubmit}>
                <div className="form-group">
                  <label className="form-label">Current Password</label>
                  <input
                    className="form-control"
                    type="password"
                    value={currentPassword}
                    onChange={e => setCurrentPassword(e.target.value)}
                    placeholder="Enter current password"
                    autoFocus
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">New Password</label>
                  <input
                    className="form-control"
                    type="password"
                    value={newPassword}
                    onChange={e => setNewPassword(e.target.value)}
                    placeholder="Enter new password (min 8 characters)"
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Confirm New Password</label>
                  <input
                    className="form-control"
                    type="password"
                    value={confirmPassword}
                    onChange={e => setConfirmPassword(e.target.value)}
                    placeholder="Confirm new password"
                  />
                </div>
                {error && <div style={{ color: '#dc3545', marginBottom: 16, fontSize: '0.9rem' }}>{error}</div>}
                {success && <div style={{ color: '#28a745', marginBottom: 16, fontSize: '0.9rem' }}>{success}</div>}
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <button
                    className="btn btn-primary"
                    style={{ flex: 1 }}
                    type="submit"
                    disabled={loading}
                  >
                    {loading ? 'Updating...' : 'Update Password'}
                  </button>
                  <button
                    className="btn"
                    style={{ flex: 1, background: '#e9ecef', color: '#333' }}
                    type="button"
                    onClick={() => {
                      setShowForm(false);
                      setCurrentPassword('');
                      setNewPassword('');
                      setConfirmPassword('');
                      setError('');
                      setSuccess('');
                    }}
                    disabled={loading}
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default ChangePassword;
