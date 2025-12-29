import React, { createContext, useState, useEffect } from 'react';
import axios from '../utils/axiosConfig';

export const UserContext = createContext();

export const UserProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(true);
  const [cart, setCart] = useState({ items: [], count: 0 });
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);

  // Sync token and user to localStorage whenever they change
  useEffect(() => {
    if (token) {
      localStorage.setItem('token', token);
      if (user) {
        localStorage.setItem('user', JSON.stringify(user));
        console.log('Token and user saved to localStorage');
      }
    } else {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      console.log('Token and user removed from localStorage');
    }
  }, [token, user]);

  useEffect(() => {
    const checkAuth = async () => {
      try {
        // Check for OAuth callback parameters
        const params = new URLSearchParams(window.location.search);
        const oauthToken = params.get('token');
        const oauthUser = params.get('user');

        if (oauthToken && oauthUser) {
          // Handle OAuth callback
          const userData = JSON.parse(decodeURIComponent(oauthUser));
          console.log('OAuth callback detected, setting user:', userData);
          setUser(userData);
          setToken(oauthToken);
          // Clean URL
          window.history.replaceState({}, document.title, window.location.pathname);
          setLoading(false);
          return;
        }

        // Check for existing token in localStorage
        const storedToken = localStorage.getItem('token');
        console.log('Checking auth - stored token exists:', !!storedToken);
        
        if (!storedToken) {
          // No token found, stay logged out
          console.log('No token found in localStorage, staying logged out');
          setUser(null);
          setToken(null);
          setLoading(false);
          return;
        }

        // Check for existing session with stored token
        console.log('Validating session with stored token...');
        console.log('Token about to send:', localStorage.getItem('token')?.substring(0, 20) + '...');
        
        try {
          const res = await axios.get('/api/auth/session');
          console.log('Session response status:', res.status);
          console.log('Session response data:', res.data);
          
          // Check if response has valid user data
          if (res.status === 200 && res.data?.user) {
            console.log('Session valid, user:', res.data.user);
            setUser(res.data.user);
            setToken(res.data.token || storedToken); // Use response token or keep stored token
          } else {
            console.warn('Invalid session response:', res.data);
            setUser(null);
            setToken(null);
            localStorage.removeItem('token');
          }
        } catch (sessionErr) {
          console.error('Session check failed with error:', {
            status: sessionErr.response?.status,
            statusText: sessionErr.response?.statusText,
            data: sessionErr.response?.data,
            message: sessionErr.message
          });
          
          // Only log out if it's a 401 (token expired/invalid)
          if (sessionErr.response?.status === 401) {
            console.log('Token invalid (401), clearing auth');
            setUser(null);
            setToken(null);
            localStorage.removeItem('token');
            localStorage.removeItem('user');
          } else {
            console.log('Session check failed but token exists, restoring from localStorage');
            // Token exists and is stored - restore user from localStorage
            const storedUser = localStorage.getItem('user');
            if (storedUser) {
              try {
                const userData = JSON.parse(storedUser);
                console.log('Restoring user from localStorage:', userData.email);
                setUser(userData);
                setToken(localStorage.getItem('token'));
              } catch (parseErr) {
                console.error('Failed to parse stored user:', parseErr);
                setUser(null);
                setToken(null);
                localStorage.removeItem('token');
                localStorage.removeItem('user');
              }
            } else {
              console.log('No stored user found in localStorage');
              setUser(null);
              setToken(null);
            }
          }
        }
      } finally {
        setLoading(false);
      }
    };

    checkAuth();
  }, []);

  const login = async (email, password) => {
    try {
      console.log('UserContext.login called with:', { email });
      const res = await axios.post('/api/auth/login', { email, password });
      console.log('Login response:', res.data);
      
      if (!res.data.user) {
        throw new Error('Invalid response: user data missing');
      }
      if (!res.data.token) {
        throw new Error('Invalid response: token missing');
      }
      
      console.log('Setting user:', res.data.user);
      setUser(res.data.user);
      console.log('Setting token...');
      setToken(res.data.token);
      console.log('Login successful');
    } catch (error) {
      console.error('Login failed:', error);
      throw error;
    }
  };

  const register = async (emailOrData, password, name) => {
    try {
      // Handle both object and individual parameter formats
      let userData;
      
      if (typeof emailOrData === 'object' && emailOrData !== null) {
        // Called with object: { email, password, name }
        userData = emailOrData;
      } else {
        // Called with individual parameters: email, password, name
        userData = {
          email: emailOrData,
          password,
          name
        };
      }

      console.log('UserContext.register called with:', { email: userData.email, name: userData.name });
      const res = await axios.post('/api/auth/register', userData);
      console.log('Register response:', res.data);
      
      if (!res.data.user) {
        throw new Error('Invalid response: user data missing');
      }
      if (!res.data.token) {
        throw new Error('Invalid response: token missing');
      }
      
      console.log('Setting user:', res.data.user);
      setUser(res.data.user);
      console.log('Setting token...');
      setToken(res.data.token);
      console.log('Registration successful');
    } catch (error) {
      console.error('Registration failed:', error);
      throw error;
    }
  };

  const googleLogin = () => {
    const apiUrl = process.env.REACT_APP_API_URL || 'http://localhost:5000';
    // Store the current URL to redirect back after login
    sessionStorage.setItem('redirectUrl', window.location.pathname);
    window.location.href = `${apiUrl}/api/auth/google`;
  };

  const logout = async () => {
    try {
      // Call backend logout endpoint
      await axios.post('/api/auth/logout');
    } catch (err) {
      console.error('Logout API call failed:', err);
    } finally {
      // Always clear local state regardless of API call result
      setUser(null);
      setToken(null);
      // Clear token from localStorage
      localStorage.removeItem('token');
      // Clear cart
      setCart({ items: [], count: 0 });
    }
  };

  const updateProfile = async (profileData) => {
    try {
      let requestData;
      let config = {};
      
      // Check if profileData is FormData (for file uploads)
      if (profileData instanceof FormData) {
        requestData = profileData;
        config.headers = {
          'Content-Type': 'multipart/form-data'
        };
      } else {
        // Regular JSON data
        requestData = profileData;
        config.headers = {
          'Content-Type': 'application/json'
        };
      }

      const res = await axios.put('/api/auth/profile', requestData, config);

      setUser(prev => ({
        ...prev,
        ...res.data.user
      }));

      return res.data.user;
    } catch (error) {
      throw new Error(error.response?.data?.message || 'Failed to update profile');
    }
  };

  const deleteAccount = async () => {
    try {
      await axios.delete('/api/auth/profile');
      setUser(null);
      setToken(null);
    } catch (error) {
      throw new Error(error.response?.data?.message || 'Failed to delete account');
    }
  };

  const fetchCart = async () => {
    if (!user) {
      setCart({ items: [], count: 0 });
      return;
    }
    try {
      const res = await axios.get('/api/cart');
      setCart({ 
        items: res.data?.items || [], 
        count: res.data?.items?.length || 0 
      });
    } catch (err) {
      console.error('Error fetching cart:', err);
      setCart({ items: [], count: 0 });
    }
  };

  const addToCart = async (productId, quantity = 1, options = {}) => {
    try {
      const payload = {
        productId,
        quantity,
        size: options.size || null,
        planter_type: options.planter_type || null,
        color: options.color || null
      };
      
      console.log('Adding to cart:', payload);
      const res = await axios.post('/api/cart', payload);
      console.log('Cart response:', res.data);
      
      // Update state with items from response
      const items = res.data?.items || [];
      setCart({ items, count: items.length });
      console.log('Cart state updated:', { items, count: items.length });
    } catch (err) {
      console.error('Error adding to cart:', err);
      throw err;
    }
  };

  const removeFromCart = async (itemId) => {
    try {
      console.log('Removing item:', itemId);
      const res = await axios.delete(`/api/cart/${itemId}`);
      console.log('Remove response:', res.data);
      
      // Update state with the response (which has the updated items array)
      const items = res.data?.items || [];
      setCart({ items, count: items.length });
      console.log('Cart state updated after removal:', { items, count: items.length });
    } catch (err) {
      console.error('Error removing from cart:', err);
      throw err;
    }
  };

  useEffect(() => {
    fetchCart();
  }, [user]);

  return (
    <UserContext.Provider value={{ 
      user, 
      token, 
      login, 
      register, 
      googleLogin, 
      logout, 
      loading,
      cart,
      addToCart,
      removeFromCart,
      updateProfile,
      deleteAccount
    }}>
      {children}
    </UserContext.Provider>
  );
};
