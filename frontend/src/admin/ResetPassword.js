import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import './AdminDashboard.css';

function ResetPassword() {
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const token = searchParams.get('token');

  useEffect(() => {
    if (!token) {
      setError('Invalid reset link. Please request a new password reset.');
    }
  }, [token]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!newPassword || !confirmPassword) {
      setError('Please fill in all fields');
      return;
    }

    if (newPassword !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    if (newPassword.length < 8) {
      setError('Password must be at least 8 characters long');
      return;
    }

    setLoading(true);

    try {
      const response = await fetch('/api/admin/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, newPassword })
      });

      const data = await response.json();

      if (response.ok) {
        setSuccess('Password reset successfully! Redirecting to login...');
        setTimeout(() => {
          navigate('/admin/login');
        }, 2000);
      } else {
        setError(data.error || 'Failed to reset password');
      }
    } catch (err) {
      setError('Failed to reset password. Please try again.');
      console.error('Reset password error:', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="admin-container" style={{ minHeight: '100vh', alignItems: 'center', justifyContent: 'center', display: 'flex', background: '#f8f9fa' }}>
      <form className="content-section" style={{ maxWidth: 400, width: '100%', margin: '0 auto', boxShadow: '0 2px 10px rgba(0,0,0,0.1)' }} onSubmit={handleSubmit}>
        <div className="modal-header" style={{ justifyContent: 'center' }}>
          <span className="modal-title">Reset Password</span>
        </div>
        <div className="modal-body">
          {!token ? (
            <div style={{ color: '#dc3545', textAlign: 'center' }}>
              Invalid reset link. Please request a new password reset.
            </div>
          ) : (
            <>
              <div className="form-group">
                <label className="form-label">New Password</label>
                <input
                  className="form-control"
                  type="password"
                  value={newPassword}
                  onChange={e => setNewPassword(e.target.value)}
                  placeholder="Enter new password (min 8 characters)"
                  autoFocus
                />
              </div>
              <div className="form-group">
                <label className="form-label">Confirm Password</label>
                <input
                  className="form-control"
                  type="password"
                  value={confirmPassword}
                  onChange={e => setConfirmPassword(e.target.value)}
                  placeholder="Confirm your password"
                />
              </div>
              {error && <div style={{ color: '#dc3545', marginBottom: 16, textAlign: 'center', fontSize: '0.9rem' }}>{error}</div>}
              {success && <div style={{ color: '#28a745', marginBottom: 16, textAlign: 'center', fontSize: '0.9rem' }}>{success}</div>}
              <button 
                className="btn btn-primary" 
                style={{ width: '100%' }} 
                type="submit"
                disabled={loading}
              >
                {loading ? 'Resetting...' : 'Reset Password'}
              </button>
            </>
          )}
        </div>
      </form>
    </div>
  );
}

export default ResetPassword;
