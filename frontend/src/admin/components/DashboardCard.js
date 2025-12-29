import React from 'react';
import '../styles/DashboardCard.css';

function DashboardCard({ icon, iconBackground, label, value, change, loading }) {
  if (loading) {
    return (
      <div className="stat-card skeleton">
        <div className="stat-header">
          <div className="stat-icon skeleton-icon"></div>
          <div className="stat-change skeleton-text"></div>
        </div>
        <div className="stat-number skeleton-text"></div>
        <div className="stat-label skeleton-text"></div>
      </div>
    );
  }

  const tooltipText = change 
    ? `${Math.abs(change)}% ${change > 0 ? 'increase' : 'decrease'} from last month`
    : 'No change from last month';

  return (
    <div className="stat-card" role="region" aria-label={`${label} statistics`}>
      <div className="stat-header">
        <div className="stat-icon" style={{ background: iconBackground }} role="img" aria-label={`${label} icon`}>
          {icon}
        </div>
        {typeof change === 'number' && (
          <div 
            className={`stat-change ${change > 0 ? 'positive' : (change < 0 ? 'negative' : '')}`}
            data-tooltip={tooltipText}
            role="status"
            aria-label={tooltipText}
          >
            {change.toFixed(1)}%
          </div>
        )}
      </div>
      <div className="stat-number" role="status">
        {value}
      </div>
      <div className="stat-label">{label}</div>
    </div>
  );
}

export default DashboardCard;