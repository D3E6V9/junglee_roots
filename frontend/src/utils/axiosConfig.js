import axios from 'axios';

const axiosInstance = axios.create({
  baseURL: process.env.REACT_APP_API_URL || 'http://localhost:5000',
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json'
  },
  timeout: 30000, // 30 second timeout
  validateStatus: function (status) {
    return status >= 200 && status < 500; // Handle only 5xx errors as errors
  }
});

// Add request interceptor for JWT token and debugging
axiosInstance.interceptors.request.use(
  (config) => {
    // Don't override if Authorization header already set
    if (config.headers.Authorization) {
      console.log(`${config.method?.toUpperCase()} ${config.url}`, 'Auth: Explicit Header');
      return config;
    }
    
    // Add JWT token from localStorage if available
    const token = localStorage.getItem('token');
    const adminToken = localStorage.getItem('adminToken');
    
    // Priority 1: If adminToken exists and we're on ANY admin-related route, use admin token
    if (adminToken && (
      config.url?.includes('/api/admin') || 
      config.url?.includes('/admin/') ||
      config.url?.includes('/api/services/admin') ||
      config.url?.includes('/services/admin') ||
      config.url?.includes('/api/services') // All service operations when admin is logged in
    )) {
      config.headers.Authorization = `Bearer ${adminToken}`;
      console.log(`${config.method?.toUpperCase()} ${config.url}`, 'Auth: Admin Token');
    }
    // Priority 2: Fall back to regular token for user routes
    else if (token && !config.url?.includes('/api/admin')) {
      config.headers.Authorization = `Bearer ${token}`;
      console.log(`${config.method?.toUpperCase()} ${config.url}`, 'Auth: User Token');
    } else {
      console.log(`${config.method?.toUpperCase()} ${config.url}`, 'Auth: None');
    }
    
    return config;
  },
  (error) => {
    console.error('Request error:', error);
    return Promise.reject(error);
  }
);

// Add response interceptor for auth errors and debugging
axiosInstance.interceptors.response.use(
  (response) => {
    // Debug logging
    console.log(`Response: ${response.status}`);
    return response;
  },
  (error) => {
    console.error('Response error:', {
      status: error.response?.status,
      url: error.config?.url,
      message: error.message,
      data: error.response?.data
    });

    // Handle authentication errors - but only redirect to admin login for admin routes
    if (error.response?.status === 401) {
      const isAdminRoute = error.config?.url?.includes('/api/admin') || 
                          error.config?.url?.includes('/admin/');
      
      if (isAdminRoute) {
        localStorage.removeItem('adminToken');
        localStorage.removeItem('admin_id');
        window.location.href = '/admin/login';
      } else {
        // For user routes, just clear the token and let the app handle it
        localStorage.removeItem('token');
        localStorage.removeItem('user_id');
      }
      
      return Promise.reject(new Error('Authentication failed. Please log in again.'));
    }

    return Promise.reject(error);
  }
);

export default axiosInstance;
