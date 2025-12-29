import React, { createContext, useState, useEffect } from 'react';
import axios from '../utils/axiosConfig';
import io from 'socket.io-client';

export const UserContext = createContext();

// Helper to decode JWT and check if expired
const decodeToken = (token) => {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    
    const payload = JSON.parse(atob(parts[1]));
    return payload;
  } catch (err) {
    console.error('Failed to decode token:', err);
    return null;
  }
};

const isTokenExpired = (token) => {
  const payload = decodeToken(token);
  if (!payload) return true;
  
  const now = Math.floor(Date.now() / 1000);
  return payload.exp <= now;
};

export const UserProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(true);
  const [cart, setCart] = useState({ items: [], count: 0 });
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);

  // Sync token and user to localStorage whenever they change
  // BUT: Only sync on CHANGES, not on initial mount
  const [isInitialized, setIsInitialized] = useState(false);
  useEffect(() => {
    if (!isInitialized) {
      setIsInitialized(true);
      return; // Skip first run to avoid clearing localStorage on mount
    }
    
    if (token && user) {
      localStorage.setItem('token', token);
      localStorage.setItem('user', JSON.stringify(user));
      console.log('✓ Token and user saved to localStorage');
    } else {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      console.log('✓ Token and user cleared from localStorage');
    }
  }, [token, user, isInitialized]);

  // Initialize auth on app startup - WITH BACKEND SESSION VERIFICATION
  useEffect(() => {
    const initializeAuth = async () => {
      console.log('\n========== AUTH INIT START ==========');
      try {
        // Check for OAuth callback parameters first
        const params = new URLSearchParams(window.location.search);
        const oauthToken = params.get('token');
        const oauthUser = params.get('user');

        if (oauthToken && oauthUser) {
          console.log('✓ OAuth callback detected');
          const userData = JSON.parse(decodeURIComponent(oauthUser));
          setUser(userData);
          setToken(oauthToken);
          window.history.replaceState({}, document.title, window.location.pathname);
          setLoading(false);
          console.log('========== AUTH INIT COMPLETE (OAuth) ==========\n');
          return;
        }

        // Try to restore from localStorage
        const storedToken = localStorage.getItem('token');
        const storedUser = localStorage.getItem('user');

        if (!storedToken || !storedUser) {
          console.log('ℹ No token/user in localStorage - user is logged out');
          setLoading(false);
          console.log('========== AUTH INIT COMPLETE (Logged Out) ==========\n');
          return;
        }

        console.log('ℹ Found token and user in localStorage');

        // Check if token is expired (client-side only)
        if (isTokenExpired(storedToken)) {
          console.log('❌ Token has expired - clearing auth');
          localStorage.removeItem('token');
          localStorage.removeItem('user');
          setUser(null);
          setToken(null);
          setLoading(false);
          console.log('========== AUTH INIT COMPLETE (Token Expired) ==========\n');
          return;
        }

        // Token is valid - now verify with backend
        console.log('🔍 Verifying session with backend...');
        try {
          const sessionRes = await axios.get('/api/auth/session', {
            headers: { 
              'Authorization': `Bearer ${storedToken}`,
              'Content-Type': 'application/json'
            }
          });

          console.log('Session response status:', sessionRes.status);
          console.log('Session response data:', sessionRes.data ? { hasUser: !!sessionRes.data.user, hasToken: !!sessionRes.data.token } : 'no data');

          // Handle both error responses (due to validateStatus config) and success responses
          if (sessionRes.status === 200 && sessionRes.data?.user) {
            console.log('✓ Session verified with backend');
            const userData = sessionRes.data.user;
            setUser(userData);
            setToken(storedToken);
            console.log('✓ Auth restored successfully from backend verification');
          } else if (sessionRes.status === 401 || !sessionRes.data?.user) {
            console.warn('⚠ Invalid session response from backend - status:', sessionRes.status);
            localStorage.removeItem('token');
            localStorage.removeItem('user');
            setUser(null);
            setToken(null);
          } else {
            console.warn('⚠ Unexpected session response status:', sessionRes.status);
            // Still restore from localStorage as fallback for unexpected statuses
            try {
              const userData = JSON.parse(storedUser);
              setUser(userData);
              setToken(storedToken);
              console.log('✓ User restored from localStorage fallback');
            } catch (parseErr) {
              console.error('Failed to parse stored user:', parseErr);
              localStorage.removeItem('token');
              localStorage.removeItem('user');
              setUser(null);
              setToken(null);
            }
          }
        } catch (sessionErr) {
          console.error('Session verification error:', sessionErr.message);
          // For network errors or other failures, restore from localStorage as fallback
          console.log('⚠ Session check failed, restoring from localStorage as fallback');
          try {
            const userData = JSON.parse(storedUser);
            setUser(userData);
            setToken(storedToken);
            console.log('✓ User restored from localStorage fallback');
          } catch (parseErr) {
            console.error('Failed to parse stored user:', parseErr);
            localStorage.removeItem('token');
            localStorage.removeItem('user');
            setUser(null);
            setToken(null);
          }
        }
      } catch (error) {
        console.error('Auth initialization error:', error);
      } finally {
        console.log('========== AUTH INIT COMPLETE ==========\n');
        setLoading(false);
      }
    };

    initializeAuth();
  }, []);

  // Listen for user deletion event (if user account is deleted by admin)
  useEffect(() => {
    if (!user) return;

    const socket = io(process.env.REACT_APP_API_URL || 'http://localhost:5000', {
      transports: ['websocket', 'polling'],
      reconnection: true
    });

    const handleUserDeleted = (data) => {
      // Check if this deletion is for the current logged-in user
      // Convert both IDs to strings for proper comparison
      const currentUserId = user._id ? user._id.toString() : null;
      const deletedUserId = data.userId ? data.userId.toString() : null;
      
      if (currentUserId && deletedUserId && currentUserId === deletedUserId) {
        console.warn('⚠️ Your account has been deleted by administrator');
        console.log('Logging out user:', data.email);
        
        // Clear user and token
        setUser(null);
        setToken(null);
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        
        // Show alert to user
        alert('Your account has been deleted by the administrator. You have been logged out.');
        
        // Redirect to home page
        window.location.href = '/';
      }
    };

    socket.on('user:deleted', handleUserDeleted);

    return () => {
      socket.off('user:deleted', handleUserDeleted);
      socket.disconnect();
    };
  }, [user]);

  const login = async (email, password) => {
    try {
      console.log('→ Login attempt:', email);
      const res = await axios.post('/api/auth/login', { email, password });
      
      if (res.status !== 200 || !res.data?.user || !res.data?.token) {
        throw new Error('Invalid response from login');
      }
      
      console.log('✓ Login successful');
      setUser(res.data.user);
      setToken(res.data.token);
      // Cart will be fetched automatically by the useEffect hook when user state changes
      
      return res.data;
    } catch (error) {
      console.error('✗ Login failed:', error.response?.data?.message || error.message);
      throw error;
    }
  };

  const register = async (emailOrData, password, name) => {
    try {
      let userData;
      
      if (typeof emailOrData === 'object' && emailOrData !== null) {
        userData = emailOrData;
      } else {
        userData = {
          email: emailOrData,
          password,
          name
        };
      }

      console.log('→ Registration attempt:', userData.email);
      const res = await axios.post('/api/auth/register', userData);
      
      if (res.status !== 201 || !res.data?.user || !res.data?.token) {
        throw new Error('Invalid response from registration');
      }
      
      console.log('✓ Registration successful');
      setUser(res.data.user);
      setToken(res.data.token);
      // Cart will be fetched automatically by the useEffect hook when user state changes
      
      return res.data;
    } catch (error) {
      console.error('✗ Registration failed:', error.response?.data?.message || error.message);
      throw error;
    }
  };

  const googleLogin = () => {
    const apiUrl = process.env.REACT_APP_API_URL || 'http://localhost:5000';
    // Preserve the full origin + path as the OAuth redirect target so backend
    // can send the browser back to the exact page after successful auth.
    const redirectTo = `${window.location.origin}${window.location.pathname}`;
    sessionStorage.setItem('redirectUrl', window.location.pathname);
    window.location.href = `${apiUrl}/api/auth/google?redirectTo=${encodeURIComponent(redirectTo)}`;
  };

  const logout = async () => {
    try {
      console.log('→ Logout initiated');
      try {
        await axios.post('/api/auth/logout');
      } catch (err) {
        console.error('Logout API call failed:', err.message);
      }
      
      setUser(null);
      setToken(null);
      // NOTE: Cart is NOT cleared on logout. Cart data persists in backend database
      // and will be fetched again when user logs back in. This allows cart to survive
      // logout/login cycles as per standard e-commerce behavior.
      setCart({ items: [], count: 0 });
      console.log('✓ Logout complete - Cart data persists on server');
    } catch (error) {
      console.error('✗ Logout error:', error);
      setUser(null);
      setToken(null);
    }
  };

  const updateProfile = async (profileData) => {
    try {
      let requestData;
      let config = {};
      
      if (profileData instanceof FormData) {
        requestData = profileData;
        config.headers = {
          'Content-Type': 'multipart/form-data'
        };
      } else {
        requestData = profileData;
        config.headers = {
          'Content-Type': 'application/json'
        };
      }

      const res = await axios.put('/api/auth/profile', requestData, config);
      
      if (res.data?.user) {
        setUser(res.data.user);
        console.log('✓ Profile updated');
      }
      
      return res.data;
    } catch (error) {
      console.error('✗ Profile update failed:', error);
      throw error;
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
      console.log('🛒 Fetching cart for user:', user._id);
      const res = await axios.get('/api/cart');
      const items = res.data?.items || [];
      setCart({ 
        items: items, 
        count: items.length 
      });
      console.log('✓ Cart fetched successfully:', { itemCount: items.length, items });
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
      logout, 
      googleLogin, 
      updateProfile,
      deleteAccount,
      loading,
      cart,
      addToCart,
      removeFromCart,
      isProfileModalOpen,
      setIsProfileModalOpen,
      fetchCart
    }}>
      {children}
    </UserContext.Provider>
  );
};
