import React, { useState, useEffect } from 'react';
import axios from 'axios';
import './PromotionBadge.css';

function PromotionBadge() {
  const [promotions, setPromotions] = useState([]);
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  // Fetch active promotions on component mount
  useEffect(() => {
    const fetchPromotions = async () => {
      try {
        setIsLoading(true);
        setError(null);
        const response = await axios.get(
          `${process.env.REACT_APP_API_URL || 'http://localhost:5000'}/api/ai/promotions`
        );
        
        // Filter only active promotions
        const activePromos = Array.isArray(response.data) 
          ? response.data.filter(p => p.active === true)
          : [];
        
        setPromotions(activePromos);
        console.log('[PromotionBadge] Fetched active promotions:', activePromos);
      } catch (err) {
        console.error('[PromotionBadge] Error fetching promotions:', err.message);
        setError(err.message);
        setPromotions([]);
      } finally {
        setIsLoading(false);
      }
    };

    fetchPromotions();
    
    // Refresh promotions every 5 minutes
    const interval = setInterval(fetchPromotions, 5 * 60 * 1000);
    return () => clearInterval(interval);
  }, []);

  // Don't render if there are no active promotions
  if (!isLoading && promotions.length === 0) {
    return null;
  }

  return (
    <div className="promotion-badge-container">
      {/* Promotion Badge Button */}
      <button
        className="promotion-badge-button"
        onClick={() => setIsOpen(!isOpen)}
        title="View active promotions"
        aria-label="Active promotions"
        disabled={isLoading}
      >
        {isLoading ? (
          <span className="promotion-badge-icon">⏳</span>
        ) : promotions.length > 0 ? (
          <>
            <span className="promotion-badge-icon">🎉</span>
            <span className="promotion-badge-count">{promotions.length}</span>
            <span className="promotion-badge-pulse"></span>
          </>
        ) : null}
      </button>

      {/* Promotion Popup */}
      {isOpen && promotions.length > 0 && (
        <div className="promotion-overlay" onClick={() => setIsOpen(false)}>
          <div className="promotion-popup" onClick={(e) => e.stopPropagation()}>
            {/* Close Button */}
            <button
              className="promotion-close"
              onClick={() => setIsOpen(false)}
              aria-label="Close promotions"
            >
              ✕
            </button>

            {/* Popup Content */}
            <div className="promotion-content">
              <div className="promotion-header">
                <span className="promotion-header-icon">🎁</span>
                <h3 className="promotion-title">Active Promotions</h3>
              </div>

              {error ? (
                <p className="promotion-error">{error}</p>
              ) : (
                <div className="promotion-list">
                  {promotions.map((promo) => (
                    <div key={promo.id || promo.code} className="promotion-item">
                      <div className="promotion-item-header">
                        <span className="promotion-code">{promo.code}</span>
                        <span className="promotion-discount">
                          {promo.discount}% OFF
                        </span>
                      </div>
                      {promo.description && (
                        <p className="promotion-description">{promo.description}</p>
                      )}
                      {promo.expiresAt && (
                        <p className="promotion-expiry">
                          Expires: {new Date(promo.expiresAt).toLocaleDateString()}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default PromotionBadge;
