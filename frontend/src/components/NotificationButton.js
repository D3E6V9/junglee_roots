import React, { useState } from 'react';
import './NotificationButton.css';

const NotificationButton = ({ notification, productId, productName, onNavigate }) => {
  const [showPopup, setShowPopup] = useState(false);

  // Debug logging
  console.log('NotificationButton received:', {
    notification,
    productId,
    productName,
    hasNotification: !!notification,
    isActive: notification?.active,
    hasMessage: !!notification?.message
  });

  // Don't render if no notification or not active
  if (!notification || !notification.active || !notification.message) {
    console.log('NotificationButton not rendering because:', {
      noNotification: !notification,
      notActive: notification && !notification.active,
      noMessage: notification && !notification.message
    });
    return null;
  }

  const handleClick = () => {
    setShowPopup(!showPopup);
  };

  const handleClosePopup = () => {
    setShowPopup(false);
  };

  const handleNavigate = () => {
    if (onNavigate) {
      onNavigate();
    }
    setShowPopup(false);
  };

  const getNotificationIcon = () => {
    switch (notification.type) {
      case 'offer':
        return '🎁';
      case 'discount':
        return '🏷️';
      case 'warning':
        return '⚠️';
      case 'info':
      default:
        return 'ℹ️';
    }
  };

  return (
    <>
      {/* Blinking Notification Button */}
      <button
        className={`notification-button notification-${notification.type}`}
        onClick={handleClick}
        aria-label={`Product notification: ${notification.message}`}
        title="Click to view notification"
      >
        <span className="notification-icon">{getNotificationIcon()}</span>
        <span className="notification-pulse"></span>
      </button>

      {/* Popup Modal */}
      {showPopup && (
        <div className="notification-overlay" onClick={handleClosePopup}>
          <div className="notification-popup" onClick={(e) => e.stopPropagation()}>
            {/* Close Button */}
            <button
              className="notification-close"
              onClick={handleClosePopup}
              aria-label="Close notification"
            >
              ✕
            </button>

            {/* Popup Content */}
            <div className="notification-content">
              <div className="notification-header">
                <span className="notification-type-icon">{getNotificationIcon()}</span>
                <h3 className="notification-title">{productName}</h3>
              </div>

              <p className="notification-message">{notification.message}</p>

              <button
                className="notification-action-button"
                onClick={handleNavigate}
              >
                View Product Details →
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default NotificationButton;
