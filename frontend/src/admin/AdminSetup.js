import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import './AdminDashboard.css';

function AdminSetup() {
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState(1);
  const [tempPassword, setTempPassword] = useState(''); // NEW: Store temp password
  const navigate = useNavigate();

  const handleCreateAdmin = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!email || !name) {
      setError('Please fill in all fields');
      return;
    }

    // Validate email
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      setError('Please enter a valid email address');
      return;
    }

    setLoading(true);

    try {
      const apiUrl = process.env.REACT_APP_API_URL || 'http://localhost:5000';
      const response = await fetch(`${apiUrl}/api/admin/create-admin`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, name })
      });

      const data = await response.json();

      if (response.ok) {
        // Show temp password if provided in response
        if (data.tempPassword) {
          setTempPassword(data.tempPassword);
          setPassword(data.tempPassword);
        } else if (data.admin?.tempPassword) {
          setTempPassword(data.admin.tempPassword);
          setPassword(data.admin.tempPassword);
        }
        setSuccess('Admin account created successfully!');
        setTimeout(() => {
          setStep(2);
        }, 1500);
      } else {
        setError(data.error || 'Failed to create admin account');
      }
    } catch (err) {
      setError('Failed to create admin account. Please try again.');
      console.error('Create admin error:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');

    if (!email || !password) {
      setError('Please fill in all fields');
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    if (password.length < 8) {
      setError('Password must be at least 8 characters long');
      return;
    }

    setLoading(true);

    try {
      const apiUrl = process.env.REACT_APP_API_URL || 'http://localhost:5000';
      const response = await fetch(`${apiUrl}/api/admin/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });

      const data = await response.json();

      if (response.ok && data.token) {
        localStorage.setItem('adminToken', data.token);
        navigate('/admin');
      } else {
        setError(data.message || 'Login failed');
      }
    } catch (err) {
      setError('Login failed. Please try again.');
      console.error('Login error:', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="admin-container" style={{ minHeight: '100vh', alignItems: 'center', justifyContent: 'center', display: 'flex', background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' }}>
      <div style={{ maxWidth: 500, width: '100%', margin: '0 auto' }}>
        {step === 1 ? (
          <form className="content-section" style={{ boxShadow: '0 10px 40px rgba(0,0,0,0.2)' }} onSubmit={handleCreateAdmin}>
            <div className="modal-header" style={{ justifyContent: 'center', background: 'linear-gradient(135deg, #4f46e5 0%, #9333ea 100%)', color: 'white' }}>
              <span className="modal-title">🚀 Admin Setup</span>
            </div>
            <div className="modal-body">
              <p style={{ color: '#666', marginBottom: '1.5rem', textAlign: 'center' }}>
                Create your first admin account to get started with Junglee
              </p>

              <div className="form-group">
                <label className="form-label">Email Address</label>
                <input
                  className="form-control"
                  type="email"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  placeholder="admin@zenbonsai.com"
                  autoFocus
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Full Name</label>
                <input
                  className="form-control"
                  type="text"
                  value={name}
                  onChange={e => setName(e.target.value)}
                  placeholder="Enter your full name"
                  required
                />
              </div>

              {error && <div style={{ color: '#dc3545', marginBottom: 16, fontSize: '0.9rem', textAlign: 'center' }}>{error}</div>}
              {success && <div style={{ color: '#28a745', marginBottom: 16, fontSize: '0.9rem', textAlign: 'center' }}>{success}</div>}

              <button
                className="btn btn-primary"
                style={{ width: '100%', marginBottom: '1rem' }}
                type="submit"
                disabled={loading}
              >
                {loading ? 'Creating Admin...' : 'Create Admin Account'}
              </button>

              <p style={{ fontSize: '0.85rem', color: '#999', marginTop: '1rem', marginBottom: 0 }}>
                ℹ️ You'll receive a welcome email with a temporary password. Use that to log in.
              </p>
            </div>
          </form>
        ) : (
          <form className="content-section" style={{ boxShadow: '0 10px 40px rgba(0,0,0,0.2)' }} onSubmit={handleLogin}>
            <div className="modal-header" style={{ justifyContent: 'center', background: 'linear-gradient(135deg, #4f46e5 0%, #9333ea 100%)', color: 'white' }}>
              <span className="modal-title">📧 Check Your Email</span>
            </div>
            <div className="modal-body">
              <p style={{ color: '#666', marginBottom: '1.5rem', textAlign: 'center' }}>
                A welcome email has been sent with your temporary password. Enter it below to log in.
              </p>

              {tempPassword && (
                <div style={{
                  background: '#fff3cd',
                  border: '1px solid #ffc107',
                  padding: '1rem',
                  borderRadius: '6px',
                  marginBottom: '1.5rem'
                }}>
                  <p style={{ margin: 0, marginBottom: '0.5rem', fontSize: '0.9rem', color: '#856404', fontWeight: 'bold' }}>
                    📧 Your Temporary Password:
                  </p>
                  <div style={{
                    background: '#fff',
                    padding: '0.75rem',
                    borderRadius: '4px',
                    fontFamily: 'monospace',
                    fontSize: '1rem',
                    wordBreak: 'break-all',
                    userSelect: 'all',
                    cursor: 'text'
                  }}>
                    {tempPassword}
                  </div>
                  <p style={{ margin: '0.5rem 0 0', fontSize: '0.85rem', color: '#856404' }}>
                    👉 The password field below is pre-filled. Click "Log In" to continue.
                  </p>
                </div>
              )}

              <div className="form-group">
                <label className="form-label">Email</label>
                <input
                  className="form-control"
                  type="email"
                  value={email}
                  disabled
                  style={{ background: '#f5f5f5', cursor: 'not-allowed' }}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Temporary Password</label>
                <input
                  className="form-control"
                  type="password"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="Enter password from email"
                  autoFocus
                  required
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
                  required
                />
              </div>

              {error && <div style={{ color: '#dc3545', marginBottom: 16, fontSize: '0.9rem', textAlign: 'center' }}>{error}</div>}

              <button
                className="btn btn-primary"
                style={{ width: '100%', marginBottom: '1rem' }}
                type="submit"
                disabled={loading}
              >
                {loading ? 'Logging In...' : 'Log In'}
              </button>

              <button
                className="btn"
                style={{ width: '100%', background: '#e9ecef', color: '#333' }}
                type="button"
                onClick={() => {
                  setStep(1);
                  setPassword('');
                  setConfirmPassword('');
                  setError('');
                  setSuccess('');
                }}
              >
                Back
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

export default AdminSetup;
