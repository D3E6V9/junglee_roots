import React, { useState, useContext, useEffect, useRef } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { UserContext } from '../context/UserContext';
import { AuthModalContext } from '../context/AuthModalContext';
import './EcommerceNavbar.css';
import AnimatedJungleeLogo from './AnimatedJungleeLogo';
import UserAuthModal from './UserAuthModal';
import UserProfileModal from './UserProfileModal';
import PromotionalNotificationBadge from './PromotionalNotificationBadge';
import axios from '../utils/axiosConfig';
import io from 'socket.io-client';

const EcommerceNavbar = () => {
  const { user, logout, cart, updateProfile } = useContext(UserContext);
  const { showAuthModal, setShowAuthModal } = useContext(AuthModalContext);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [isProfileDropdownOpen, setIsProfileDropdownOpen] = useState(false);
  const [logo, setLogo] = useState(null);
  const [isScrolled, setIsScrolled] = useState(false);
  const profileRef = useRef(null);
  const location = useLocation();
  const socketRef = useRef(null);

  // Log user changes for debugging
  useEffect(() => {
    console.log('Navbar: user changed', user ? { id: user.id, name: user.name, email: user.email } : 'null');
  }, [user]);

  // Handle scroll for frosted glass effect
  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 0);
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Fetch logo on component mount and setup Socket.io listener
  useEffect(() => {
    // Try to hydrate logo from localStorage for instant render on SPA navigation
    try {
      const cached = localStorage.getItem('siteLogo');
      if (cached) {
        const parsed = JSON.parse(cached);
        if (parsed && parsed.cloudinaryUrl) {
          setLogo(parsed);
        }
      }
    } catch (err) {
      console.warn('Could not read cached logo from localStorage', err.message);
    }

    const fetchLogo = async () => {
      try {
        console.log('🔍 [Navbar] Fetching logo on component mount...');
        const response = await axios.get('/api/content/logo/current');
        console.log('📡 [Navbar] Response received:', response.data);
        
        if (response.data.logo && response.data.logo.cloudinaryUrl) {
          console.log('✅ [Navbar] Logo fetched successfully:', {
            url: response.data.logo.cloudinaryUrl,
            publicId: response.data.logo.cloudinaryPublicId,
            uploadedAt: response.data.logo.uploadedAt
          });
          setLogo(response.data.logo);
          // Cache logo for faster subsequent navigations
          try {
            localStorage.setItem('siteLogo', JSON.stringify(response.data.logo));
          } catch (err) {
            console.warn('Could not cache logo to localStorage', err.message);
          }
        } else {
          console.log('⚠️ [Navbar] Response received but no logo URL found');
        }
      } catch (error) {
        console.log('⚠️ [Navbar] Error fetching logo:', {
          status: error.response?.status,
          message: error.message
        });
      }
    };

    fetchLogo();

    // Re-fetch logo when window/tab regains focus (helps reflect admin changes)
    const handleFocus = () => {
      console.log('🔁 [Navbar] Window focused - re-fetching logo');
      fetchLogo();
    };
    window.addEventListener('focus', handleFocus);

    // Initialize Socket.io connection for real-time logo updates
    try {
      console.log('🔌 [Navbar] Initializing Socket.io connection...');
      if (!socketRef.current) {
        socketRef.current = io(process.env.REACT_APP_SOCKET_URL || 'http://localhost:5000', {
          reconnection: true,
          reconnectionDelay: 1000,
          reconnectionDelayMax: 5000,
          reconnectionAttempts: 5
        });

        socketRef.current.on('connect', () => {
          console.log('✅ [Navbar] Socket.io connected');
        });

        socketRef.current.on('disconnect', () => {
          console.log('⚠️ [Navbar] Socket.io disconnected');
        });

        // Listen for logo updates from admin panel
        socketRef.current.on('logoUpdated', (data) => {
          console.log('📡 [Navbar] Socket.io logoUpdated event received:', data);
          if (data.logo && data.logo.cloudinaryUrl) {
            console.log('✅ [Navbar] Updating logo from Socket event');
            setLogo(data.logo);
            try { localStorage.setItem('siteLogo', JSON.stringify(data.logo)); } catch (e) { console.warn('Could not cache logo', e.message); }
          } else {
            console.warn('⚠️ [Navbar] Socket event received but missing logo URL');
          }
        });

        // Listen for logo deletion
        socketRef.current.on('logoDeleted', () => {
          console.log('📡 [Navbar] Socket.io logoDeleted event received');
          try { localStorage.removeItem('siteLogo'); } catch (e) { }
          setLogo(null);
        });

        console.log('✅ [Navbar] Socket.io listeners configured');
      }
    } catch (error) {
      console.log('⚠️ [Navbar] Socket.io connection error:', error.message);
    }

    return () => {
      // Cleanup Socket.io listeners when component unmounts
      if (socketRef.current) {
        console.log('🧹 [Navbar] Cleaning up Socket.io listeners');
        socketRef.current.off('logoUpdated');
        socketRef.current.off('logoDeleted');
      }
      window.removeEventListener('focus', handleFocus);
    };
  }, []);

  const handleCollectionsClick = (e) => {
    e.preventDefault();
    if (location.pathname === '/') {
      const element = document.getElementById('collections');
      if (element) {
        element.scrollIntoView({ behavior: 'smooth' });
      }
    } else {
      // Navigate to home, then scroll to collections
      window.location.href = '/#collections';
    }
  };

  const handleServicesClick = (e) => {
    e.preventDefault();
    if (location.pathname === '/') {
      // Small delay to ensure DOM is ready
      setTimeout(() => {
        const element = document.getElementById('services');
        if (element) {
          element.scrollIntoView({ behavior: 'smooth' });
        }
      }, 100);
    } else {
      // Navigate to home, then scroll to services
      window.location.href = '/#services';
    }
  };

  const handleContactClick = (e) => {
    e.preventDefault();
    if (location.pathname === '/') {
      const element = document.getElementById('contact');
      if (element) {
        element.scrollIntoView({ behavior: 'smooth' });
      }
    } else {
      // Navigate to home, then scroll to contact/footer
      window.location.href = '/#contact';
    }
  };

  const handleProfileToggle = () => {
    setIsProfileDropdownOpen(!isProfileDropdownOpen);
  };

  const getProfileImage = () => {
    if (user?.photoURL) {
      return user.photoURL;  // Google Auth photo
    } else if (user?.avatar) {
      return user.avatar;    // Regular user avatar
    }
    return '/default-avatar.png';  // Default avatar
  };

  const getAvatarInitial = () => {
    if (user?.name) {
      return user.name.charAt(0).toUpperCase();
    }
    return 'U';
  };

  const handleLoginClick = () => {
    setShowAuthModal(true);
  };

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (profileRef.current && !profileRef.current.contains(event.target)) {
        setIsProfileDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  return (
    <>
      <nav className={`navbar ${isScrolled ? 'navbar-scrolled' : ''}`}>
        {/* Logo - Left */}
        <Link to="/" className="navbar-logo" aria-label="Home">
          {logo && logo.cloudinaryUrl ? (
            // Show uploaded logo if available
            <img
              src={logo.cloudinaryUrl}
              alt="Logo"
              className="navbar-logo-image"
              title="Junglee"
              onError={() => {
                console.warn('Navbar logo failed to load, falling back to animated wordmark');
                // Remove cached logo to avoid repeatedly trying a broken URL
                try { localStorage.removeItem('siteLogo'); } catch (e) {}
                setLogo(null);
              }}
            />
          ) : (
            // Fallback: Animated Junglee wordmark
            <AnimatedJungleeLogo className="navbar-junglee-fallback" />
          )}
        </Link>

        {/* Navigation Links - Center */}
        <ul className="nav-links">
          <li><NavLink to="/" end>Home</NavLink></li>
          <li><a href="/" onClick={handleCollectionsClick}>Collections</a></li>
          <li><NavLink to="/about-us">About Us</NavLink></li>
          <li><a href="/" onClick={handleServicesClick}>Services</a></li>
        </ul>

        {/* Right Section - Cart, Notifications, Profile */}
        <div className="nav-right">
          {/* Cart */}
          <Link to="/cart" className="icon-button cart-icon">
            <i className="fas fa-shopping-cart"></i>
            {cart.count > 0 && <span className="cart-badge">{cart.count}</span>}
          </Link>

          {/* Promotional Notifications - Left of Profile */}
          <PromotionalNotificationBadge />

          {/* Profile / Login */}
          {user ? (
            <div className="user-profile" ref={profileRef}>
              <div 
                className="user-avatar"
                onClick={handleProfileToggle}
              >
                {getAvatarInitial()}
              </div>
              {isProfileDropdownOpen && (
                <div className="profile-dropdown">
                  <div className="dropdown-header">
                    <div className="dropdown-avatar">
                      {getAvatarInitial()}
                    </div>
                    <div className="user-info">
                      <span className="user-name">{user.name}</span>
                      <span className="user-email">{user.email}</span>
                    </div>
                  </div>
                  <div className="dropdown-menu">
                    <button 
                      className="menu-item"
                      onClick={() => {
                        setIsProfileModalOpen(true);
                        setIsProfileDropdownOpen(false);
                      }}
                    >
                      <i className="fas fa-user-edit"></i>
                      Edit Profile
                    </button>
                    <Link to="/cart" className="menu-item">
                      <i className="fas fa-shopping-cart"></i>
                      Cart
                    </Link>
                    <Link to="/orders" className="menu-item">
                      <i className="fas fa-box"></i>
                      Orders
                    </Link>
                    <button className="menu-item" onClick={logout}>
                      <i className="fas fa-sign-out-alt"></i>
                      Logout
                    </button>
                  </div>
                </div>
              )}
              {isProfileModalOpen && (
                <UserProfileModal 
                  isOpen={isProfileModalOpen} 
                  onClose={() => setIsProfileModalOpen(false)} 
                />
              )}
            </div>
          ) : (
            <button onClick={handleLoginClick} className="login-button">
              <i className="fas fa-user"></i>
              Login
            </button>
          )}
        </div>
      </nav>
      {showAuthModal && <UserAuthModal onClose={() => setShowAuthModal(false)} />}
    </>
  );
};

export default EcommerceNavbar;
