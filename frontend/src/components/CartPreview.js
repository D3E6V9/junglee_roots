import React, { useContext } from 'react';
import { Link } from 'react-router-dom';
import { UserContext } from '../context/UserContext';
import './CartPreview.css';

const CartPreview = () => {
  const { user, cart } = useContext(UserContext);

  // If user is not logged in, show login prompt
  if (!user) {
    return (
      <div className="cart-preview-container">
        <div className="cart-preview-empty">
          <div className="empty-icon">🛒</div>
          <h4>Shopping Cart</h4>
          <p>Please login to view your cart</p>
          <Link to="/login" className="login-link">Login to add items</Link>
        </div>
      </div>
    );
  }

  // If cart is empty or no items
  if (!cart || !cart.items || cart.items.length === 0) {
    return (
      <div className="cart-preview-container">
        <div className="cart-preview-empty">
          <div className="empty-icon">🛒</div>
          <h4>Shopping Cart</h4>
          <p>Your cart is empty</p>
          <p className="empty-hint">Items will appear here when you add them</p>
        </div>
      </div>
    );
  }

  // Calculate total
  const cartTotal = cart.items.reduce((sum, item) => {
    const itemPrice = item.product?.price || 0;
    return sum + (itemPrice * item.quantity);
  }, 0);

  return (
    <div className="cart-preview-container">
      <div className="cart-preview-header">
        <h4>Shopping Cart</h4>
        <span className="item-count">{cart.items.length} item{cart.items.length !== 1 ? 's' : ''}</span>
      </div>
      
      <div className="cart-preview-items">
        {cart.items.slice(0, 3).map((item, idx) => (
          <div key={idx} className="cart-preview-item">
            <div className="item-image-wrapper">
              {item.product?.images && item.product.images.length > 0 ? (
                <img 
                  src={item.product.images[0]?.url || item.product.images[0]} 
                  alt={item.product.name}
                  className="item-image"
                  onError={(e) => { e.target.src = '/placeholder-product.png'; }}
                />
              ) : (
                <div className="item-image-placeholder">📷</div>
              )}
            </div>
            
            <div className="item-details">
              <h5 className="item-name">{item.product?.name || 'Product'}</h5>
              
              <div className="item-specs">
                {item.selectedSize && item.selectedSize !== '-' && (
                  <span className="spec-badge">Size: {item.selectedSize}</span>
                )}
                {item.selectedPlanter && item.selectedPlanter !== '-' && (
                  <span className="spec-badge">Type: {item.selectedPlanter}</span>
                )}
                {item.selectedPlanterColor && item.selectedPlanterColor !== '-' && (
                  <span className="spec-badge">Color: {item.selectedPlanterColor}</span>
                )}
              </div>
              
              <div className="item-footer">
                <span className="item-qty">Qty: {item.quantity}</span>
                <span className="item-price">Rs. {(item.product?.price * item.quantity || 0).toFixed(2)}</span>
              </div>
            </div>
          </div>
        ))}
      </div>

      {cart.items.length > 3 && (
        <div className="cart-preview-more">
          <p>+ {cart.items.length - 3} more item{cart.items.length - 3 !== 1 ? 's' : ''} in cart</p>
        </div>
      )}

      <div className="cart-preview-footer">
        <div className="cart-total">
          <span>Total:</span>
          <span className="total-price">Rs. {cartTotal.toFixed(2)}</span>
        </div>
        <Link to="/cart" className="view-cart-btn">
          <i className="fas fa-arrow-right"></i>
          View Full Cart
        </Link>
      </div>
    </div>
  );
};

export default CartPreview;
