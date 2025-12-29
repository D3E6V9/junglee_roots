import React, { useState } from 'react';
import axios from '../utils/axiosConfig';
import Analytics from '../analytics/ZenBonsaiAnalytics';

function Register() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    // Validate inputs
    if (!name || !email || !password) {
      setError('Please fill in all fields');
      setLoading(false);
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match');
      setLoading(false);
      return;
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters');
      setLoading(false);
      return;
    }

    try {
      const response = await axios.post(
        '/api/auth/register',
        { name, email, password }
      );

      // Track registration event after successful registration
      Analytics.track('user_registration', { email, name });
      
      // Store token if provided
      if (response.data.token) {
        localStorage.setItem('token', response.data.token);
      }

      window.location = '/login';
    } catch (err) {
      const message = err.response?.data?.message || 'Registration failed. Please try again.';
      setError(message);
      console.error('Registration error:', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} style={{
      maxWidth: 400,
      margin: '4rem auto',
      background: 'white',
      borderRadius: 16,
      boxShadow: '0 4px 24px rgba(44, 62, 45, 0.08)',
      padding: '2rem',
      display: 'flex',
      flexDirection: 'column',
      gap: '1.2rem',
      fontFamily: 'Georgia, serif'
    }}>
      <h2 style={{
        textAlign: 'center',
        color: '#2c5530',
        fontWeight: 700,
        marginBottom: '1rem',
        fontSize: '2rem',
        letterSpacing: 1
      }}>Register</h2>
      {error && <div style={{ color: '#ff6b6b', textAlign: 'center', marginBottom: 8, padding: '0.8rem', backgroundColor: '#ffe0e0', borderRadius: 8 }}>{error}</div>}
      <input 
        type="text" 
        value={name} 
        onChange={e => setName(e.target.value)} 
        placeholder="Full Name" 
        required 
        disabled={loading}
        style={{
          padding: '0.8rem 1rem',
          borderRadius: 8,
          border: '1px solid #e0e0e0',
          fontSize: '1rem',
          outline: 'none',
          fontFamily: 'inherit',
          opacity: loading ? 0.6 : 1
        }} 
      />
      <input 
        type="email" 
        value={email} 
        onChange={e => setEmail(e.target.value)} 
        placeholder="Email" 
        required 
        disabled={loading}
        style={{
          padding: '0.8rem 1rem',
          borderRadius: 8,
          border: '1px solid #e0e0e0',
          fontSize: '1rem',
          outline: 'none',
          fontFamily: 'inherit',
          opacity: loading ? 0.6 : 1
        }} 
      />
      <input 
        type="password" 
        value={password} 
        onChange={e => setPassword(e.target.value)} 
        placeholder="Password (min. 6 characters)" 
        required 
        disabled={loading}
        style={{
          padding: '0.8rem 1rem',
          borderRadius: 8,
          border: '1px solid #e0e0e0',
          fontSize: '1rem',
          outline: 'none',
          fontFamily: 'inherit',
          opacity: loading ? 0.6 : 1
        }} 
      />
      <input 
        type="password" 
        value={confirmPassword} 
        onChange={e => setConfirmPassword(e.target.value)} 
        placeholder="Confirm Password" 
        required 
        disabled={loading}
        style={{
          padding: '0.8rem 1rem',
          borderRadius: 8,
          border: '1px solid #e0e0e0',
          fontSize: '1rem',
          outline: 'none',
          fontFamily: 'inherit',
          opacity: loading ? 0.6 : 1
        }} 
      />
      <button 
        type="submit" 
        disabled={loading}
        style={{
          background: loading ? '#999' : 'linear-gradient(135deg, #667d4a 0%, #8fa876 100%)',
          color: 'white',
          border: 'none',
          borderRadius: 8,
          padding: '0.9rem',
          fontWeight: 700,
          fontSize: '1.1rem',
          cursor: loading ? 'not-allowed' : 'pointer',
          marginTop: 8,
          transition: 'background 0.3s'
        }}>
        {loading ? 'Registering...' : 'Register'}
      </button>
    </form>
  );
}

export default Register;
