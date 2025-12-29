import React, { useState, useContext, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { AdminAuthContext } from '../context/AdminAuthContext';
import './AdminDashboard.css';

function AdminLogin() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { adminLogin } = useContext(AdminAuthContext);

  // Handle OAuth callback
  useEffect(() => {
    const token = searchParams.get('token');
    const errorParam = searchParams.get('error');

    if (errorParam) {
      let errorMessage = 'Authentication failed';
      if (errorParam === 'auth_failed') {
        errorMessage = 'Authentication failed. Please try again.';
      } else if (errorParam === 'server_error') {
        errorMessage = 'Server error during authentication. Please try again.';
      }
      setError(errorMessage);
      // Clean up URL
      window.history.replaceState({}, document.title, '/admin/login');
      return;
    }

    if (token) {
      // Store the token and redirect
      localStorage.setItem('adminToken', token);
      // Redirect to admin dashboard
      navigate('/admin');
    }
  }, [searchParams, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const result = await adminLogin(email, password);
      if (result.success) {
        navigate('/admin');
      } else {
        setError(result.error || 'Login failed. Please check your credentials.');
      }
    } catch (err) {
      setError('An unexpected error occurred. Please try again.');
      console.error('Login error:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async (resetEmail) => {
    if (!resetEmail) {
      setError('Please enter your email address');
      return;
    }
    
    try {
      setLoading(true);
      setError('');
      const response = await fetch('/api/admin/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: resetEmail })
      });
      
      const data = await response.json();
      if (response.ok) {
        alert('Password reset link has been sent to your email');
        setShowForgotPassword(false);
        setEmail('');
      } else {
        setError(data.error || 'Failed to send reset link');
      }
    } catch (err) {
      setError('Failed to send reset link. Please try again.');
      console.error('Forgot password error:', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="admin-container" style={{ minHeight: '100vh', alignItems: 'center', justifyContent: 'center', display: 'flex', background: '#f8f9fa' }}>
      <form className="content-section" style={{ maxWidth: 400, width: '100%', margin: '0 auto', boxShadow: '0 2px 10px rgba(0,0,0,0.1)' }} onSubmit={handleSubmit}>
        <div className="modal-header" style={{ justifyContent: 'center' }}>
          <span className="modal-title">Admin Login</span>
        </div>
        <div className="modal-body">
          {!showForgotPassword ? (
            <>
              <div className="form-group">
                <label className="form-label">Email</label>
                <input
                  className="form-control"
                  type="email"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  placeholder="admin@example.com"
                  autoFocus
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Password</label>
                <input
                  className="form-control"
                  type="password"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  required
                />
              </div>
              {error && <div style={{ color: '#dc3545', marginBottom: 16, textAlign: 'center', fontSize: '0.9rem' }}>{error}</div>}
              <button 
                className="btn btn-primary" 
                style={{ width: '100%' }} 
                type="submit"
                disabled={loading}
              >
                {loading ? 'Logging in...' : 'Login'}
              </button>
              <div style={{ marginTop: '1rem', textAlign: 'center' }}>
                <button
                  type="button"
                  onClick={() => {
                    setShowForgotPassword(true);
                    setError('');
                  }}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: '#2c5530',
                    cursor: 'pointer',
                    textDecoration: 'underline',
                    fontSize: '0.9rem',
                    padding: '0'
                  }}
                >
                  Forgot Password?
                </button>
              </div>
            </>
          ) : (
            <>
              <h4 style={{ marginBottom: '1rem', fontSize: '1.1rem' }}>Reset Password</h4>
              <p style={{ color: '#666', fontSize: '0.9rem', marginBottom: '1rem' }}>
                Enter your email address and we'll send you a link to reset your password.
              </p>
              <div className="form-group">
                <label className="form-label">Email</label>
                <input
                  className="form-control"
                  type="email"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  placeholder="admin@example.com"
                  autoFocus
                  required
                />
              </div>
              {error && <div style={{ color: '#dc3545', marginBottom: 16, textAlign: 'center', fontSize: '0.9rem' }}>{error}</div>}
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <button 
                  className="btn btn-primary" 
                  style={{ flex: 1 }} 
                  type="button"
                  onClick={() => handleForgotPassword(email)}
                  disabled={loading}
                >
                  {loading ? 'Sending...' : 'Send Reset Link'}
                </button>
                <button 
                  className="btn" 
                  style={{ flex: 1, background: '#e9ecef', color: '#333' }} 
                  type="button"
                  onClick={() => {
                    setShowForgotPassword(false);
                    setEmail('');
                    setError('');
                  }}
                  disabled={loading}
                >
                  Back
                </button>
              </div>
            </>
          )}
        </div>
      </form>
    </div>
  );
}

export default AdminLogin;
