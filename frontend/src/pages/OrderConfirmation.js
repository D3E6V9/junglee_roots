import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import axios from '../utils/axiosConfig';
import styles from './OrderConfirmation.module.css';

export default function OrderConfirmation() {
  const { orderId } = useParams();
  const navigate = useNavigate();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchOrder = async () => {
      try {
        const response = await axios.get(`/api/orders/${orderId}`);
        // Validate that response has required structure
        if (!response.data || !response.data.items) {
          setError('Invalid order data received');
          setLoading(false);
          return;
        }
        setOrder(response.data);
        setLoading(false);
      } catch (err) {
        // Handle 401 (unauthorized) by redirecting to login
        if (err.response?.status === 401) {
          setError('Your session has expired. Please log in again.');
          setTimeout(() => navigate('/'), 3000);
        } else {
          setError(err.response?.data?.message || 'Failed to load order');
        }
        setLoading(false);
      }
    };

    if (orderId) {
      fetchOrder();
    }
  }, [orderId, navigate]);

  if (loading) {
    return (
      <div className={styles.container}>
        <div className={styles.loading}>Loading order details...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className={styles.container}>
        <div className={styles.error}>
          <h2>Error Loading Order</h2>
          <p>{error}</p>
          <Link to="/orders" className={styles.link}>View All Orders</Link>
        </div>
      </div>
    );
  }

  if (!order) {
    return (
      <div className={styles.container}>
        <div className={styles.error}>
          <h2>Order Not Found</h2>
          <p>We couldn't find the order you're looking for.</p>
          <Link to="/" className={styles.link}>Return Home</Link>
        </div>
      </div>
    );
  }

  // Ensure order has the required structure
  if (!order.items || !Array.isArray(order.items)) {
    return (
      <div className={styles.container}>
        <div className={styles.error}>
          <h2>Invalid Order Data</h2>
          <p>The order data is corrupted. Please try again.</p>
          <Link to="/orders" className={styles.link}>View All Orders</Link>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <div className={styles.confirmation}>
        <div className={styles.header}>
              <h1>Order Confirmed!</h1>
              <div className={styles.checkmark}>✓</div>
            </div>

        <div className={styles.orderInfo}>
          <h2>Order #{order._id}</h2>
          <p className={styles.status}>Status: {order.status}</p>
          
          <div className={styles.items}>
            <h3>Items Ordered</h3>
            {order.items.map((item, index) => (
              <div key={index} className={styles.item}>
                <div className={styles.itemInfo}>
                  <span className={styles.quantity}>{item.quantity}x</span>
                  <span className={styles.name}>{item.product?.name || 'Product'}</span>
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
                <span className={styles.price}>Rs. {(item.price * item.quantity).toFixed(2)}</span>
              </div>
            ))}
          </div>

          <div className={styles.totals}>
            <div className={styles.subtotal}>
              <span>Subtotal:</span>
              <span>Rs. {(order.subtotal || 0).toFixed(2)}</span>
            </div>
            {order.shipping && order.shipping > 0 && (
              <div className={styles.shipping}>
                <span>Shipping:</span>
                <span>Rs. {(order.shipping || 0).toFixed(2)}</span>
              </div>
            )}
            <div className={styles.total}>
              <span>Total:</span>
              <span>Rs. {(order.total || order.subtotal || 0).toFixed(2)}</span>
            </div>
          </div>

          {order.shippingAddress && (
            <div className={styles.shipping}>
              <h3>Shipping To</h3>
              <p>{order.shippingAddress.street}</p>
              <p>{order.shippingAddress.city}, {order.shippingAddress.state} {order.shippingAddress.zipCode}</p>
              <p>{order.shippingAddress.country}</p>
            </div>
          )}
        </div>

        <div className={styles.actions}>
          <Link to="/orders" className={styles.viewOrders}>View All Orders</Link>
          <Link to="/" className={styles.continueShopping}>Continue Shopping</Link>
        </div>
      </div>
    </div>
  );
}