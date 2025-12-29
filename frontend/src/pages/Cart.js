import React, { useEffect, useState, useContext } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { UserContext } from '../context/UserContext';
import axios from '../utils/axiosConfig';
import formatCurrency from '../utils/formatCurrency';
import styles from './Cart.module.css';

function Cart() {
  const { user, cart, removeFromCart, addToCart } = useContext(UserContext);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  if (!user) {
    return (
      <div className={styles.container}>
        <div className={styles.notLoggedIn}>
          <i className="fas fa-lock"></i>
          <h2>Please login to view your cart</h2>
          <p>You need to be logged in to access your shopping cart</p>
          <Link to="/" className={styles.backButton}>Back to Shop</Link>
        </div>
      </div>
    );
  }

  if (!cart || cart.items.length === 0) {
    return (
      <div className={styles.container}>
        <div className={styles.emptyCart}>
          <i className="fas fa-shopping-cart"></i>
          <h2>Your cart is empty</h2>
          <p>Start shopping to add items to your cart</p>
          <Link to="/" className={styles.shopButton}>Continue Shopping</Link>
        </div>
      </div>
    );
  }

  const handleRemove = async (itemId) => {
    try {
      setLoading(true);
      await removeFromCart(itemId);
      setLoading(false);
    } catch (err) {
      console.error('Error removing item:', err);
      setLoading(false);
    }
  };

  const handleQuantityChange = async (itemId, newQuantity) => {
    if (newQuantity < 1) {
      await handleRemove(itemId);
      return;
    }
    
    try {
      const item = cart.items.find(i => i._id === itemId);
      if (item) {
        const quantityDiff = newQuantity - item.quantity;
        if (quantityDiff > 0) {
          await addToCart(item.product._id, quantityDiff);
        } else {
          // For decreasing, we'd need an update endpoint
          // For now, just show the UI update
        }
      }
    } catch (err) {
      console.error('Error updating quantity:', err);
    }
  };

  const total = cart.items.reduce((sum, item) => {
    const price = item.product?.price || 0;
    return sum + (price * item.quantity);
  }, 0);

  const FREE_SHIPPING_THRESHOLD = Number(process.env.REACT_APP_FREE_SHIPPING_THRESHOLD) || 50;

  const itemCount = cart.items.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <h1 className={styles.title}>Shopping Cart</h1>
        <p className={styles.itemCount}>{itemCount} item{itemCount !== 1 ? 's' : ''}</p>
      </div>

      <div className={styles.cartGrid}>
        <div className={styles.cartItems}>
          {cart.items.map((item) => (
            <div key={item._id} className={styles.cartItem}>
              <div className={styles.itemImageWrapper}>
                <img 
                  src={item.product?.images?.[0]?.url || item.product?.images?.[0] || '/placeholder.jpg'}
                  alt={item.product?.name}
                  className={styles.itemImage}
                />
              </div>

              <div className={styles.itemDetails}>
                <h3 className={styles.itemName}>{item.product?.name}</h3>
                <p className={styles.itemPrice}>Rs. {item.product?.price?.toFixed(2)}</p>
                
                <div className={styles.itemOptions}>
                  {item.selectedSize && (
                    <span className={styles.option}>
                      <strong>Size:</strong> {item.selectedSize}
                    </span>
                  )}
                  {item.selectedPlanter && (
                    <span className={styles.option}>
                      <strong>Planter:</strong> {item.selectedPlanter}
                    </span>
                  )}
                  {item.selectedPlanterColor && (
                    <span className={styles.option}>
                      <strong>Color:</strong> {item.selectedPlanterColor}
                    </span>
                  )}
                </div>
              </div>

              <div className={styles.itemQuantity}>
                <div className={styles.quantityControls}>
                  <button 
                    className={styles.quantityBtn}
                    onClick={() => handleQuantityChange(item._id, item.quantity - 1)}
                    disabled={loading}
                  >
                    −
                  </button>
                  <span className={styles.quantityValue}>{item.quantity}</span>
                  <button 
                    className={styles.quantityBtn}
                    onClick={() => handleQuantityChange(item._id, item.quantity + 1)}
                    disabled={loading}
                  >
                    +
                  </button>
                </div>
              </div>

              <div className={styles.itemTotal}>
                <p className={styles.totalLabel}>Subtotal</p>
                <p className={styles.totalAmount}>
                  Rs. {(item.product?.price * item.quantity)?.toFixed(2)}
                </p>
              </div>

              <button 
                className={styles.removeBtn}
                onClick={() => handleRemove(item._id)}
                disabled={loading}
                title="Remove from cart"
                aria-label="Remove from cart"
              >
                {/* Inline SVG trash icon to avoid relying on external icon fonts */}
                <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">
                  <path d="M9 3v1H4v2h1v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V6h1V4h-5V3H9zm2 3h2v12h-2V6zM7 6h2v12H7V6zm8 0h2v12h-2V6z" />
                </svg>
              </button>
            </div>
          ))}
        </div>

        <div className={styles.cartSummary}>
          <h2>Order Summary</h2>

          <div className={styles.summaryLine}>
            <span>Subtotal ({itemCount} item{itemCount !== 1 ? 's' : ''})</span>
            <span>{formatCurrency(total)}</span>
          </div>


          {/* Shipping line removed: do not display shipping on cart summary */}

          <div className={styles.summaryLine}>
            <span>Tax</span>
            <span>Calculated at checkout</span>
          </div>

          <div className={styles.summaryDivider}></div>

          <div className={styles.totalLine}>
            <span>Total</span>
            <span>{formatCurrency(total)}</span>
          </div>

          <button 
            className={styles.checkoutBtn}
            onClick={() => navigate('/checkout')}
          >
            Proceed to Checkout
          </button>

          <Link to="/" className={styles.continueShopping}>
            Continue Shopping
          </Link>

          {/* Cart footer info removed — no promotional or shipping messages displayed here. */}
        </div>
      </div>
    </div>
  );
}

export default Cart;
