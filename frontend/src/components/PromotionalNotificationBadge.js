import React, { useState, useEffect } from 'react';
import axios from 'axios';
import './PromotionalNotificationBadge.css';

function PromotionalNotificationBadge() {
  const [notifications, setNotifications] = useState([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [isExpanded, setIsExpanded] = useState(false);

  useEffect(() => {
    fetchNotifications();
    // Refresh notifications every 30 seconds
    const interval = setInterval(fetchNotifications, 30000);
    return () => clearInterval(interval);
  }, []);

  const fetchNotifications = async () => {
    try {
      const response = await axios.get(
        `${process.env.REACT_APP_API_URL || 'http://localhost:5000'}/api/products`
      );
      
      // Filter products with active notifications
      const productsWithNotifications = response.data.filter(
        product => product.notification?.active && product.notification?.message
      );
      
      setNotifications(productsWithNotifications);
      setLoading(false);
    } catch (error) {
      console.error('[PromotionalNotificationBadge] Error fetching notifications:', error);
      setLoading(false);
    }
  };

  if (loading || notifications.length === 0) {
    return null;
  }

  const currentNotification = notifications[activeIndex];
  const notificationIcons = {
    'offer': '🎁',
    'discount': '🏷️',
    'warning': '⚠️',
    'info': 'ℹ️'
  };
  const icon = notificationIcons[currentNotification.notification?.type] || 'ℹ️';

  const handleNext = () => {
    setActiveIndex((prev) => (prev + 1) % notifications.length);
  };

  const handlePrev = () => {
    setActiveIndex((prev) => (prev - 1 + notifications.length) % notifications.length);
  };

  return (
    <>
      {/* Bell Icon Badge */}
      <button
        className={`notification-bell-button notification-type-${currentNotification.notification?.type}`}
        onClick={() => setIsExpanded(!isExpanded)}
        title="Click to view promotions"
        aria-label="View promotions"
      >
        🔔
        {notifications.length > 0 && (
          <span className="notification-badge-count">{notifications.length}</span>
        )}
      </button>

      {/* Expanded Notification Slide */}
      {isExpanded && (
        <div className="notification-slide-container">
          <div className={`notification-slide notification-type-${currentNotification.notification?.type}`}>
            {/* Close Button */}
            <button
              className="notification-slide-close"
              onClick={() => setIsExpanded(false)}
              aria-label="Close notifications"
            >
              ✕
            </button>

            {/* Notification Header */}
            <div className="notification-slide-header">
              <h3>🔔 Promotions</h3>
            </div>

            {/* Notification Content */}
            <div className="notification-slide-content">
              <div className="notification-type-badge">
                {icon} {currentNotification.notification?.type.toUpperCase()}
              </div>
              
              <div className="notification-product">
                <h4>{currentNotification.name}</h4>
              </div>
              
              <div className="notification-message">
                {currentNotification.notification?.message}
              </div>
            </div>

            {/* Navigation */}
            {notifications.length > 1 && (
              <div className="notification-slide-navigation">
                <button 
                  className="nav-button prev" 
                  onClick={handlePrev}
                  aria-label="Previous promotion"
                >
                  ‹
                </button>
                
                <div className="notification-counter">
                  {activeIndex + 1} / {notifications.length}
                </div>
                
                <button 
                  className="nav-button next" 
                  onClick={handleNext}
                  aria-label="Next promotion"
                >
                  ›
                </button>
              </div>
            )}

            {/* Dots */}
            {notifications.length > 1 && (
              <div className="notification-dots">
                {notifications.map((_, index) => (
                  <div
                    key={index}
                    className={`dot ${index === activeIndex ? 'active' : ''}`}
                    onClick={() => setActiveIndex(index)}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}

export default PromotionalNotificationBadge;
