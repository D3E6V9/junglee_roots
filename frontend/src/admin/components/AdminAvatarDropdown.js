import React, { useState, useRef, useEffect, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import { AdminAuthContext } from '../../context/AdminAuthContext';
import '../styles/AdminAvatarDropdown.css';

export default function AdminAvatarDropdown({ adminUser }) {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef(null);
  const navigate = useNavigate();
  const { adminLogout } = useContext(AdminAuthContext);

  // Generate avatar from admin name (first letter)
  const getAdminAvatar = () => {
    if (adminUser?.name) {
      return adminUser.name.charAt(0).toUpperCase();
    }
    return 'A';
  };

  // Get admin display role
  const getAdminRole = () => {
    if (adminUser?.role) {
      return adminUser.role.charAt(0).toUpperCase() + adminUser.role.slice(1);
    }
    return 'Administrator';
  };

  // Handle logout
  const handleLogout = () => {
    localStorage.removeItem('adminToken');
    adminLogout && adminLogout();
    setIsOpen(false);
    navigate('/admin/login');
  };

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [isOpen]);

  return (
    <div className="admin-avatar-dropdown" ref={dropdownRef}>
      <button
        className="avatar-button"
        onClick={() => setIsOpen(!isOpen)}
        aria-label="Open admin menu"
        aria-expanded={isOpen}
      >
        <div className="avatar-circle">{getAdminAvatar()}</div>
        <div className="avatar-info">
          <div className="avatar-name">{adminUser?.name || 'Administrator'}</div>
          <div className="avatar-role">{getAdminRole()}</div>
        </div>
        <div className={`avatar-icon ${isOpen ? 'open' : ''}`}>
          ▼
        </div>
      </button>

      {isOpen && (
        <div className="dropdown-menu" role="menu">
          <div className="dropdown-header">
            <div className="dropdown-avatar-large">{getAdminAvatar()}</div>
            <div className="dropdown-user-info">
              <div className="dropdown-name">{adminUser?.name || 'Administrator'}</div>
              <div className="dropdown-email">{adminUser?.email}</div>
            </div>
          </div>

          <div className="dropdown-divider"></div>

          <button
            className="dropdown-item logout-item"
            onClick={handleLogout}
            role="menuitem"
          >
            <span className="dropdown-icon">🚪</span>
            <span className="dropdown-label">Logout</span>
          </button>
        </div>
      )}
    </div>
  );
}
