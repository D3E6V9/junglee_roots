import React, { useState, useContext, useEffect } from 'react';
import { UserContext } from '../context/UserContext';
import { AuthModalContext } from '../context/AuthModalContext';
import ForgotPasswordModal from './ForgotPasswordModal';
import './UserAuthModal.css';

const UserAuthModal = ({ onClose }) => {
  const { login, register, googleLogin } = useContext(UserContext);
  const { setShowAuthModal, pendingAction, setPendingAction } = useContext(AuthModalContext);
  const [activeTab, setActiveTab] = useState('login');
  const [form, setForm] = useState({
    email: '',
    password: '',
    name: '',
    confirmPassword: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [forgotPassword, setForgotPassword] = useState(false);

  // Handle click outside modal to close
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (e.target.classList.contains('modal-backdrop')) {
        onClose();
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [onClose]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    
    try {
      console.log(`Attempting ${activeTab} with email:`, form.email);
      
      if (activeTab === 'login') {
        console.log('Calling login function...');
        await login(form.email, form.password);
      } else {
        console.log('Calling register function...');
        if (form.password !== form.confirmPassword) {
          throw new Error('Passwords do not match');
        }
        await register(form.email, form.password, form.name);
      }
      
      console.log('Auth successful, closing modal...');
      // Close modal first, then execute pending action after a brief delay
      // to allow UserContext state to update
      onClose();
      
      if (pendingAction) {
        console.log('Executing pending action...');
        setPendingAction(null);
        setTimeout(() => {
          pendingAction();
        }, 200);
      }
    } catch (err) {
      console.error('Auth error:', err);
      const errorMessage = err.response?.data?.message || err.message || 'An error occurred';
      setError(errorMessage);
    }
    setLoading(false);
  };

  return (
    <div className="modal-backdrop">
      <div className="modal-content" onClick={e => e.stopPropagation()}>
        <button className="close-btn" onClick={onClose} aria-label="Close">
          <i className="fas fa-times"></i>
        </button>

        <div className="modal-header">
          <div className="logo-container">
            <i className="fas fa-tree logo-icon"></i>
            <h2>Junglee</h2>
          </div>
          
          <div className="toggle-container">
            <button 
              className={`toggle-btn ${activeTab === 'login' ? 'active' : ''}`}
              onClick={() => setActiveTab('login')}
            >
              Sign In
            </button>
            <button 
              className={`toggle-btn ${activeTab === 'register' ? 'active' : ''}`}
              onClick={() => setActiveTab('register')}
            >
              Sign Up
            </button>
          </div>
        </div>

        {error && <div className="error-message">{error}</div>}

        <form onSubmit={handleSubmit} className="auth-form">
          {activeTab === 'register' && (
            <div className="form-group">
              <label htmlFor="name">Full Name</label>
              <input
                id="name"
                type="text"
                value={form.name}
                onChange={e => setForm({ ...form, name: e.target.value })}
                required
              />
            </div>
          )}
          
          <div className="form-group">
            <label htmlFor="email">Email</label>
            <input
              id="email"
              type="email"
              value={form.email}
              onChange={e => setForm({ ...form, email: e.target.value })}
              required
            />
          </div>
          
          <div className="form-group">
            <label htmlFor="password">Password</label>
            <input
              id="password"
              type="password"
              value={form.password}
              onChange={e => setForm({ ...form, password: e.target.value })}
              required
            />
            {activeTab === 'login' && (
              <button 
                type="button" 
                className="forgot-password-link"
                onClick={() => setForgotPassword(true)}
              >
                Forgot Password?
              </button>
            )}
          </div>

          {activeTab === 'register' && (
            <div className="form-group">
              <input
                type="password"
                value={form.confirmPassword}
                onChange={e => setForm({ ...form, confirmPassword: e.target.value })}
                placeholder="Confirm Password"
                required
              />
            </div>
          )}

          <button 
            type="submit" 
            className="submit-btn" 
            disabled={loading}
          >
            {loading ? 'Please wait...' : activeTab === 'login' ? 'Login' : 'Register'}
          </button>

          <div className="divider">
            <span>or</span>
          </div>

          <button
            type="button"
            onClick={googleLogin}
            className="google-btn"
          >
            <i className="fab fa-google"></i>
            Continue with Google
          </button>
        </form>
      </div>

      <ForgotPasswordModal 
        isOpen={forgotPassword} 
        onClose={() => setForgotPassword(false)}
      />
    </div>
  );
};

export default UserAuthModal;
