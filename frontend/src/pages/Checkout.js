import React, { useEffect, useState, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from '../utils/axiosConfig';
import formatCurrency from '../utils/formatCurrency';
import Analytics from '../analytics/ZenBonsaiAnalytics';
import { UserContext } from '../context/UserContext';
import { AuthModalContext } from '../context/AuthModalContext';
import styles from './Checkout.module.css';

function Checkout() {
  const navigate = useNavigate();
  const { user, cart: cartItems } = useContext(UserContext);
  const { setShowAuthModal } = useContext(AuthModalContext);
  
  const [cart, setCart] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    address: '',
    city: '',
    state: '',
    zipCode: '',
    country: 'Nepal'
  });

  useEffect(() => {
    // If not logged in, show auth modal
    if (!user) {
      setShowAuthModal(true);
      navigate('/');
      return;
    }

    // Fetch cart from backend
    fetchCart();
  }, [user, navigate, setShowAuthModal]);

  const fetchCart = async () => {
    try {
      const response = await axios.get('/api/cart');
      setCart(response.data);
      setLoading(false);

      // Pre-fill form with user data
      if (user) {
        setFormData(prev => ({
          ...prev,
          name: user.name || '',
          email: user.email || '',
          phone: user.phone || '',
          address: user.address || ''
        }));
      }
    } catch (err) {
      console.error('Error fetching cart:', err);
      setError('Failed to load cart');
      setLoading(false);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handlePlaceOrder = async (e) => {
    e.preventDefault();
    
    // Validate required fields
    if (!formData.name || !formData.email || !formData.phone || !formData.address || !formData.city || !formData.state || !formData.zipCode) {
      setError('Please fill in all required fields');
      return;
    }

    setSubmitting(true);
    setError('');
    setMessage('');

    try {
      const response = await axios.post('/api/orders', {
        shipping: {
          address: formData.address,
          city: formData.city,
          state: formData.state,
          zipCode: formData.zipCode,
          country: formData.country,
          street: formData.address
        },
        contact: {
          name: formData.name,
          email: formData.email,
          phone: formData.phone
        }
      });

      // Track analytics
      Analytics.track('purchase', {
        order_id: response.data._id,
        total_value: response.data.total,
        products: response.data.items.map(item => ({
          id: item.product?._id || item.productId,
          name: item.product?.name || 'Product',
          quantity: item.quantity,
          price: item.price
        }))
      });

      setMessage('Order placed successfully!');
      
      // Redirect to order confirmation
      setTimeout(() => {
        navigate(`/orders/${response.data._id}`);
      }, 1500);

    } catch (err) {
      console.error('Error placing order:', err);
      setError(err.response?.data?.message || 'Failed to place order. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (!user) {
    return (
      <div className={styles.container}>
        <div className={styles.message}>
          <p>Please log in to checkout</p>
          <button onClick={() => navigate('/')}>Return to Home</button>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className={styles.container}>
        <div className={styles.loading}>Loading checkout...</div>
      </div>
    );
  }

  if (!cart || cart.items.length === 0) {
    return (
      <div className={styles.container}>
        <div className={styles.empty}>
          <h2>Your Cart is Empty</h2>
          <p>Add items to your cart before checking out.</p>
          <button onClick={() => window.location.href = '/#collections'}>Continue Shopping</button>
        </div>
      </div>
    );
  }

  const subtotal = cart.items.reduce((sum, item) => sum + (item.product?.price || 0) * item.quantity, 0);
  const total = subtotal;

  return (
    <div className={styles.container}>
      <div className={styles.checkoutContent}>
        <div className={styles.cartSummary}>
          <h2>Order Summary</h2>
          <div className={styles.items}>
            {cart.items.map((item) => (
              <div key={item._id} className={styles.item}>
                <div className={styles.itemDetails}>
                  <span className={styles.name}>{item.product?.name || 'Product'}</span>
                  <span className={styles.quantity}>Qty: {item.quantity}</span>
                  {item.selectedSize && (
                    <span className={styles.selectedSize}>Size: {item.selectedSize}</span>
                  )}
                  {item.selectedPlanter && (
                    <span className={styles.selectedPlanter}>Planter: {item.selectedPlanter}</span>
                  )}
                  {item.selectedPlanterColor && (
                    <span className={styles.selectedColor}>Color: {item.selectedPlanterColor}</span>
                  )}
                </div>
                <span className={styles.price}>{formatCurrency((item.product?.price || 0) * item.quantity)}</span>
              </div>
            ))}
          </div>
          <div className={styles.totals}>
            <div className={styles.subtotal}>
              <span>Subtotal:</span>
              <span>{formatCurrency(subtotal)}</span>
            </div>
            <div className={styles.total}>
              <span>Total:</span>
              <span>{formatCurrency(total)}</span>
            </div>
          </div>
        </div>

        <form onSubmit={handlePlaceOrder} className={styles.checkoutForm}>
          <h2>Shipping & Contact Information</h2>
          
          {error && <div className={styles.error}>{error}</div>}
          {message && <div className={styles.success}>{message}</div>}

          <div className={styles.formGroup}>
            <label htmlFor="name">Full Name *</label>
            <input
              type="text"
              id="name"
              name="name"
              value={formData.name}
              onChange={handleInputChange}
              placeholder="Enter your full name"
              required
            />
          </div>

          <div className={styles.formGroup}>
            <label htmlFor="email">Email Address *</label>
            <input
              type="email"
              id="email"
              name="email"
              value={formData.email}
              onChange={handleInputChange}
              placeholder="Enter your email address"
              required
            />
          </div>

          <div className={styles.formGroup}>
            <label htmlFor="phone">Phone Number *</label>
            <input
              type="tel"
              id="phone"
              name="phone"
              value={formData.phone}
              onChange={handleInputChange}
              placeholder="Enter your phone number"
              required
            />
          </div>

          <div className={styles.formGroup}>
            <label htmlFor="address">Address *</label>
            <input
              type="text"
              id="address"
              name="address"
              value={formData.address}
              onChange={handleInputChange}
              placeholder="Enter your address"
              required
            />
          </div>

          <div className={styles.formRow}>
            <div className={styles.formGroup}>
              <label htmlFor="city">City *</label>
              <input
                type="text"
                id="city"
                name="city"
                value={formData.city}
                onChange={handleInputChange}
                placeholder="City"
                required
              />
            </div>

            <div className={styles.formGroup}>
              <label htmlFor="state">State *</label>
              <input
                type="text"
                id="state"
                name="state"
                value={formData.state}
                onChange={handleInputChange}
                placeholder="State"
                required
              />
            </div>
          </div>

          <div className={styles.formRow}>
            <div className={styles.formGroup}>
              <label htmlFor="zipCode">ZIP Code *</label>
              <input
                type="text"
                id="zipCode"
                name="zipCode"
                value={formData.zipCode}
                onChange={handleInputChange}
                placeholder="ZIP Code"
                required
              />
            </div>

            <div className={styles.formGroup}>
              <label htmlFor="country">Country</label>
              <input
                type="text"
                id="country"
                name="country"
                value={formData.country}
                onChange={handleInputChange}
              />
            </div>
          </div>

          <button 
            type="submit" 
            className={styles.submitBtn}
            disabled={submitting}
          >
            {submitting ? 'Processing...' : 'Place Order'}
          </button>

          <button 
            type="button"
            className={styles.cancelBtn}
            onClick={() => navigate('/cart')}
            disabled={submitting}
          >
            Back to Cart
          </button>
        </form>
      </div>
    </div>
  );
}

export default Checkout;
