import React from 'react';
import { useNavigate } from 'react-router-dom';
import '../styles/Products.css';

const ProductCard = ({ product }) => {
  const navigate = useNavigate();

  const handleClick = () => {
    navigate(`/product/${product._id}`);
  };

  const getBadges = () => {
    const badges = [];
    if (product.featured) {
      badges.push(<span key="featured" className="badge featured">Featured</span>);
    }
    if (product.isNew) {
      badges.push(<span key="new" className="badge new">New</span>);
    }
    if (product.status === 'on-sale') {
      badges.push(<span key="sale" className="badge sale">Sale</span>);
    }
    if (product.notification?.active && product.notification?.message) {
      const notificationIcons = {
        'offer': '🎁',
        'discount': '🏷️',
        'warning': '⚠️',
        'info': 'ℹ️'
      };
      const icon = notificationIcons[product.notification.type] || 'ℹ️';
      badges.push(
        <span key="notification" className={`badge notification notification-${product.notification.type}`}>
          {icon} {product.notification.type.charAt(0).toUpperCase() + product.notification.type.slice(1)}
        </span>
      );
    }
    return badges;
  };

  return (
    <div className="bonsai-card scroll-animate" onClick={handleClick}>
      <div className="card-image">
        <img 
          src={product.image} 
          alt={product.name}
          onError={(e) => {
            e.target.onerror = null;
            e.target.src = '/placeholder-bonsai.jpg';
          }}
        />
      </div>
      {getBadges()}
      <div className="card-content">
        <h3 className="card-title">{product.name}</h3>
        <p className="card-description">{product.description}</p>
        <div className="card-price">
          {product.status === 'on-sale' && product.originalPrice && (
            <>
              <span className="original-price">Rs. {product.originalPrice}</span>
              <span className="savings">Save Rs. {(product.originalPrice - product.price).toFixed(2)}</span>
            </>
          )}
          <span className={product.status === 'on-sale' ? 'sale-price' : ''}>
            Rs. {product.price}
          </span>
        </div>
      </div>
    </div>
  );
};

export default ProductCard;
