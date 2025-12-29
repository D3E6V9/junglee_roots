import React, { useState } from 'react';
import axios from '../utils/axiosConfig';
import './ForgotPasswordModal.css';

const ForgotPasswordModal = ({ isOpen, onClose }) => {
  const [step, setStep] = useState('email'); // 'email', 'token', 'reset', 'success'
  const [email, setEmail] = useState('');
  const [token, setToken] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const handleRequestReset = async (e) => {
    e.preventDefault();
    if (!email) {
      setError('Email is required');
      return;
    }

    setLoading(true);
    setError('');
    try {
      await axios.post('/api/auth/forgot-password', { email });
      setSuccessMessage('Check your email for password reset link');
      setStep('success');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to request reset');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyToken = async (e) => {
    e.preventDefault();
    if (!token) {
      setError('Reset code is required');
      return;
    }

    setLoading(true);
    setError('');
    try {
      await axios.post('/api/auth/verify-reset-token', { token });
      setStep('reset');
    } catch (err) {
      setError(err.response?.data?.message || 'Invalid or expired token');
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    
    if (!password) {
      setError('Password is required');
      return;
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters');
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    setLoading(true);
    setError('');
    try {
      await axios.post('/api/auth/reset-password', {
        token,
        password,
        confirmPassword
      });
      setSuccessMessage('Password reset successful! You can now log in.');
      setStep('success');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to reset password');
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setStep('email');
    setEmail('');
    setToken('');
    setPassword('');
    setConfirmPassword('');
    setError('');
    setSuccessMessage('');
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="forgot-password-modal-overlay">
      <div className="forgot-password-modal">
        <button className="close-btn" onClick={handleClose}>×</button>

        {step === 'email' && (
          <div className="modal-content">
            <h2>Reset Password</h2>
            <p className="modal-description">Enter your email to receive a password reset link</p>

            <form onSubmit={handleRequestReset}>
              {error && <div className="error-message">{error}</div>}

              <div className="form-group">
                <label>Email Address</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="your@email.com"
                  disabled={loading}
                  required
                />
              </div>

              <button type="submit" className="submit-btn" disabled={loading}>
                {loading ? 'Sending...' : 'Send Reset Link'}
              </button>

              <p className="modal-footer">
                Remember your password?{' '}
                <a href="/login" onClick={() => handleClose()}>
                  Log in
                </a>
              </p>
            </form>
          </div>
        )}

        {step === 'token' && (
          <div className="modal-content">
            <h2>Enter Reset Code</h2>
            <p className="modal-description">Enter the code from your email</p>

            <form onSubmit={handleVerifyToken}>
              {error && <div className="error-message">{error}</div>}

              <div className="form-group">
                <label>Reset Code</label>
                <input
                  type="text"
                  value={token}
                  onChange={(e) => setToken(e.target.value)}
                  placeholder="Enter the code from your email"
                  disabled={loading}
                  required
                />
              </div>

              <button type="submit" className="submit-btn" disabled={loading}>
                {loading ? 'Verifying...' : 'Verify Code'}
              </button>

              <button 
                type="button" 
                className="back-btn"
                onClick={() => setStep('email')}
              >
                Back
              </button>
            </form>
          </div>
        )}

        {step === 'reset' && (
          <div className="modal-content">
            <h2>Create New Password</h2>
            <p className="modal-description">Enter your new password</p>

            <form onSubmit={handleResetPassword}>
              {error && <div className="error-message">{error}</div>}

              <div className="form-group">
                <label>New Password</label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 6 characters"
                  disabled={loading}
                  required
                />
              </div>

              <div className="form-group">
                <label>Confirm Password</label>
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Confirm your password"
                  disabled={loading}
                  required
                />
              </div>

              <div className="password-requirements">
                <p>Password must:</p>
                <ul>
                  <li className={password.length >= 6 ? 'valid' : ''}>
                    Be at least 6 characters
                  </li>
                  <li className={password === confirmPassword && password.length > 0 ? 'valid' : ''}>
                    Match confirmation password
                  </li>
                </ul>
              </div>

              <button type="submit" className="submit-btn" disabled={loading}>
                {loading ? 'Resetting...' : 'Reset Password'}
              </button>

              <button 
                type="button" 
                className="back-btn"
                onClick={() => setStep('token')}
              >
                Back
              </button>
            </form>
          </div>
        )}

        {step === 'success' && (
          <div className="modal-content success">
            <div className="success-icon">✓</div>
            <h2>Success!</h2>
            <p className="success-message">{successMessage}</p>
            <button className="submit-btn" onClick={handleClose}>
              Close
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default ForgotPasswordModal;
