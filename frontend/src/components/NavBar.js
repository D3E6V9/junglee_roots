import React, { useState, useContext, useRef, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { UserContext } from '../context/UserContext';
import UserProfileModal from './UserProfileModal';
import UserAuthModal from './UserAuthModal';
import './NavBar.css';

const NavBar = () => {
  const { user, cart } = useContext(UserContext);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const profileRef = useRef(null);
  const location = useLocation();

  const handleCollectionsClick = (e) => {
    if (location.pathname === '/') {
      e.preventDefault();
      const element = document.getElementById('collections');
      if (element) {
        element.scrollIntoView({ behavior: 'smooth' });
      }
    }
  };

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (profileRef.current && !profileRef.current.contains(event.target)) {
        setShowProfileMenu(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <nav className="navbar">
      <div className="nav-content">
        {/* Logo */}
        <div className="logo">
          <Link to="/">🌳 VEDAMRIT</Link>
        </div>

        {/* Navigation Links */}
        <div className="nav-links">
          <Link to="/collections" onClick={handleCollectionsClick}>Collections</Link>
          <Link to="/about-us">About Us</Link>
          <Link to="/contact">Contact</Link>
        </div>

        {/* User and Cart Actions */}
        <div className="nav-actions">
          <Link to="/cart" className="cart-icon">
            🛒 Cart
            {cart.count > 0 && <span className="cart-badge">{cart.count}</span>}
          </Link>

          {user ? (
            <div className="user-profile" ref={profileRef}>
              <img
                src={user.profilePhoto || `https://ui-avatars.com/api/?name=${encodeURIComponent(user.name)}&background=2c5530&color=fff`}
                alt="Profile"
                className="profile-avatar"
                onClick={() => setShowProfileMenu(!showProfileMenu)}
              />
              {showProfileMenu && (
                <div className="profile-menu">
                  <div className="profile-menu-header">
                    <img
                      src={user.profilePhoto || `https://ui-avatars.com/api/?name=${encodeURIComponent(user.name)}&background=2c5530&color=fff`}
                      alt="Profile"
                      className="menu-avatar"
                    />
                    <div className="menu-user-info">
                      <h4>{user.name}</h4>
                      <p>{user.email}</p>
                    </div>
                  </div>
                  <button
                    className="menu-item"
                    onClick={() => {
                      setShowProfileMenu(false);
                      setShowProfileModal(true);
                    }}
                  >
                    <i className="fas fa-user"></i>
                    Edit Profile
                  </button>
                  <Link to="/orders" className="menu-item">
                    <i className="fas fa-box"></i>
                    Orders
                  </Link>
                </div>
              )}
            </div>
          ) : (
            <button 
              className="login-btn"
              onClick={() => setShowAuthModal(true)}
            >
              Login
            </button>
          )}
        </div>
      </div>

      {showProfileModal && (
        <UserProfileModal onClose={() => setShowProfileModal(false)} />
      )}

      {showAuthModal && (
        <UserAuthModal onClose={() => setShowAuthModal(false)} />
      )}
    </nav>
  );
};

export default NavBar;
