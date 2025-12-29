import React, { createContext, useState, useEffect } from 'react';
import axios from '../utils/axiosConfig';

export const AdminAuthContext = createContext(null);

export const AdminAuthProvider = ({ children }) => {
  const [adminUser, setAdminUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Load admin user from token on mount
  useEffect(() => {
    const token = localStorage.getItem('adminToken');
    if (token) {
      // Verify token is still valid by calling /api/admin/me
      axios.get(
        '/api/admin/me',
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      )
        .then(response => {
          console.log('Admin context loaded user:', response.data);
          setAdminUser(response.data);
          setLoading(false);
        })
        .catch(err => {
          console.error('Failed to load admin user:', err);
          localStorage.removeItem('adminToken');
          setLoading(false);
        });
    } else {
      setLoading(false);
    }
  }, []);

  const adminLogin = async (email, password) => {
    try {
      const response = await axios.post('/api/admin/login', {
        email,
        password
      });

      if (response.data.token) {
        localStorage.setItem('adminToken', response.data.token);
        setAdminUser(response.data);
        return { success: true };
      }
      return { success: false, error: 'Invalid credentials' };
    } catch (error) {
      return { success: false, error: error.response?.data?.message || 'Login failed' };
    }
  };

  const adminLogout = () => {
    localStorage.removeItem('adminToken');
    setAdminUser(null);
  };

  const value = {
    adminUser,
    adminLogin,
    adminLogout,
    loading
  };

  return (
    <AdminAuthContext.Provider value={value}>
      {children}
    </AdminAuthContext.Provider>
  );
};
