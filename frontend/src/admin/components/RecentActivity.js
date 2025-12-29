import React from 'react';
import '../styles/RecentActivity.css';

function RecentActivity({ activities, loading, limit = 5 }) {
  if (loading) {
    return (
      <div className="recent-activity">
        {[...Array(limit)].map((_, idx) => (
          <div key={idx} className="activity-item skeleton">
            <div className="activity-icon skeleton-circle"></div>
            <div className="activity-content">
              <div className="skeleton-text"></div>
              <div className="skeleton-text" style={{ width: '60%' }}></div>
            </div>
            <div className="activity-time skeleton-text" style={{ width: '20%' }}></div>
          </div>
        ))}
      </div>
    );
  }

  // Map actions to categories
  const getActivityCategory = (action) => {
    if (!action) return 'other';
    const lowerAction = action.toLowerCase();
    if (lowerAction.includes('login') || lowerAction.includes('access') || lowerAction.includes('auth')) return 'security';
    if (lowerAction.includes('product') || lowerAction.includes('inventory')) return 'product';
    if (lowerAction.includes('order') || lowerAction.includes('payment')) return 'order';
    if (lowerAction.includes('stock') || lowerAction.includes('inventory')) return 'inventory';
    if (lowerAction.includes('user') || lowerAction.includes('customer')) return 'user';
    return 'other';
  };

  const getCategoryBadgeColor = (category) => {
    switch (category) {
      case 'security': return '#5B7FFF';
      case 'product': return '#4ECB71';
      case 'order': return '#A366FF';
      case 'inventory': return '#FF9F43';
      case 'user': return '#FF6B6B';
      default: return '#95A5A6';
    }
  };

  const getCategoryLabel = (category) => {
    switch (category) {
      case 'security': return 'SECURITY';
      case 'product': return 'PRODUCT';
      case 'order': return 'ORDER';
      case 'inventory': return 'INVENTORY';
      case 'user': return 'USER';
      default: return 'OTHER';
    }
  };

  const getActivityIcon = (category) => {
    switch (category) {
      case 'security': return '🔐';
      case 'product': return '🌿';
      case 'order': return '📦';
      case 'inventory': return '📋';
      case 'user': return '👤';
      default: return '⚙️';
    }
  };

  const formatTime = (timestamp) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffInMinutes = Math.floor((now - date) / (1000 * 60));
    
    if (diffInMinutes < 1) return 'Just now';
    if (diffInMinutes < 60) return `${diffInMinutes}m ago`;
    if (diffInMinutes < 1440) return `${Math.floor(diffInMinutes / 60)}h ago`;
    return date.toLocaleDateString();
  };

  // Format activity description
  const formatActivityDescription = (action, meta) => {
    if (!action) return 'Unknown action';
    // Parse action like "admin_login" to "Admin Login"
    return action
      .split('_')
      .map(word => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');
  };

  return (
    <div className="recent-activity" role="log" aria-label="Recent activities">
      {activities.slice(0, limit).map((activity, idx) => {
        const category = getActivityCategory(activity.action);
        const categoryColor = getCategoryBadgeColor(category);
        const icon = getActivityIcon(category);
        
        return (
          <div key={idx} className="activity-item" role="article">
            <div 
              className="activity-icon"
              style={{ backgroundColor: categoryColor }}
              role="img"
              aria-label={`${category} activity`}
              title={category}
            >
              {icon}
            </div>
            <div className="activity-content">
              <div className="activity-header">
                <div className="activity-title">{formatActivityDescription(activity.action, activity.meta)}</div>
                <span 
                  className="activity-badge"
                  style={{ 
                    backgroundColor: categoryColor,
                    color: '#fff'
                  }}
                >
                  {getCategoryLabel(category)}
                </span>
              </div>
              {activity.meta && Object.keys(activity.meta).length > 0 && (
                <div className="activity-details">
                  {activity.meta.description || 
                    Object.entries(activity.meta)
                      .slice(0, 2)
                      .map(([key, val]) => `${val}`)
                      .join(' • ')}
                </div>
              )}
            </div>
            <time className="activity-time" dateTime={activity.createdAt}>
              {formatTime(activity.createdAt)}
            </time>
          </div>
        );
      })}
    </div>
  );
}

export default RecentActivity;