import React from 'react';
import '../styles/PerformanceMetrics.css';

function PerformanceMetrics({ performance = {}, loading = false }) {
  const metrics = [
    { label: 'Traffic', value: performance.traffic ?? 0, icon: '📈', color: '#45b7d1' },
    { label: 'Engagement', value: performance.engagement ?? 0, icon: '💬', color: '#a366ff' },
    { label: 'Conversion', value: performance.conversion ?? 0, icon: '🎯', color: '#ff9f43' }
  ];

  if (loading) {
    return (
      <div className="performance-section">
        <h2 className="section-title">Performance</h2>
        <div className="metrics-grid">
          {metrics.map((metric, idx) => (
            <div key={idx} className="metric-card skeleton">
              <div className="metric-header skeleton-text"></div>
              <div className="metric-value skeleton-text"></div>
              <div className="metric-bar skeleton-bar"></div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="performance-section">
      <h2 className="section-title">Performance</h2>
      <div className="metrics-grid">
        {metrics.map((metric, idx) => (
          <div key={idx} className="metric-card">
            <div className="metric-header">
              <span className="metric-icon" style={{ fontSize: '1.5rem' }}>{metric.icon}</span>
              <span className="metric-label">{metric.label}</span>
            </div>
            <div className="metric-value">{metric.value}%</div>
            <div className="metric-bar-container">
              <div 
                className="metric-bar"
                style={{
                  width: `${metric.value}%`,
                  backgroundColor: metric.color
                }}
              ></div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default PerformanceMetrics;
