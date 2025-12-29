import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import axios from '../utils/axiosConfig';
import { io } from 'socket.io-client';
import styles from './Orders.module.css';

function Orders() {
  const [orders, setOrders] = useState([]);
  const [pagination, setPagination] = useState({ current: 1, pages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [statusUpdateNotifications, setStatusUpdateNotifications] = useState({});

  useEffect(() => {
    fetchOrders(currentPage);
  }, [currentPage]);

  // Socket.io listener for real-time order status updates
  useEffect(() => {
    const socket = io();
    
    // Listen for order updates from the admin
    socket.on(`user_order_update_${getCurrentUserId()}`, (data) => {
      console.log('🔔 Order status update received:', data);
      
      // Update order status in the list
      setOrders(prevOrders =>
        prevOrders.map(order =>
          order._id === data.orderId ? { ...order, status: data.status } : order
        )
      );
      
      // Show notification
      setStatusUpdateNotifications(prev => ({
        ...prev,
        [data.orderId]: data.message
      }));
      
      // Remove notification after 4 seconds
      setTimeout(() => {
        setStatusUpdateNotifications(prev => {
          const updated = { ...prev };
          delete updated[data.orderId];
          return updated;
        });
      }, 4000);
    });
    
    // Also listen for generic order updates
    socket.on('order_status_updated', (data) => {
      console.log('🔄 Generic order status update (checking if relevant):', data);
      setOrders(prevOrders =>
        prevOrders.map(order =>
          order._id === data.orderId ? { ...order, status: data.status } : order
        )
      );
    });
    
    return () => socket.disconnect();
  }, []);

  const getCurrentUserId = () => {
    // This would normally come from your auth context or local storage
    // For now, return a placeholder - adjust based on your auth implementation
    try {
      const userToken = localStorage.getItem('token') || localStorage.getItem('authToken');
      if (userToken) {
        // Decode JWT to get user ID if needed, or store it separately
        return localStorage.getItem('userId') || 'unknown';
      }
    } catch (e) {
      console.log('Could not get user ID:', e);
    }
    return 'unknown';
  };

  const fetchOrders = async (page) => {
    try {
      setLoading(true);
      setError(null);
      const response = await axios.get(`/api/orders?page=${page}&limit=5`);
      
      // Ensure orders is an array
      const ordersData = Array.isArray(response.data.orders) ? response.data.orders : [];
      setOrders(ordersData);
      
      // Ensure pagination object with required fields
      const paginationData = response.data.pagination || {};
      setPagination({
        current: paginationData.current || page,
        pages: typeof paginationData.pages === 'number' ? paginationData.pages : 1,
        total: typeof paginationData.total === 'number' ? paginationData.total : 0
      });
    } catch (err) {
      setError('Failed to fetch orders. Please try again later.');
      console.error('Error fetching orders:', err);
      // Set default state on error
      setOrders([]);
      setPagination({ current: 1, pages: 1, total: 0 });
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  const formatCurrency = (amount) => {
    const num = Number(amount) || 0;
    try {
      return `Rs. ${num.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    } catch (e) {
      return `Rs. ${num.toFixed(2)}`;
    }
  };

  const getStatusClassName = (status) => {
    const statusMap = {
      pending: styles.status_pending,
      processing: styles.status_processing,
      shipped: styles.status_shipped,
      delivered: styles.status_completed,
      cancelled: styles.status_cancelled
    };
    return `${styles.orderStatus} ${statusMap[status.toLowerCase()] || styles.status_pending}`;
  };

  if (loading) {
    return (
      <div className={styles.loading}>
        <p>Loading your orders...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className={styles.error}>
        <p>{error}</p>
      </div>
    );
  }

  if (!Array.isArray(orders) || orders.length === 0) {
    return (
      <div className={styles.container}>
        <div className={styles.noOrders}>
          <h2 className={styles.noOrdersTitle}>No Orders Yet</h2>
          <p className={styles.noOrdersText}>
            Looks like you haven't made any orders yet. Start shopping to see your orders here!
          </p>
          <Link to="/" className={styles.shopNowButton}>
            Shop Now
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <div className={styles.header}>
            <h1 className={styles.title}>Your Orders</h1>
          </div>

      <div className={styles.orderGrid}>
        {orders.map((order) => (
          <div key={order._id} className={styles.orderCard}>
            {/* Status Update Notification */}
            {statusUpdateNotifications[order._id] && (
              <div className={styles.statusNotification}>
                <span className={styles.notificationIcon}>🔔</span>
                <span className={styles.notificationText}>{statusUpdateNotifications[order._id]}</span>
              </div>
            )}

            <div className={styles.orderHeader}>
              <div>
                <span className={styles.orderNumber}>Order #{order._id}</span>
                <br />
                <span className={styles.orderDate}>{formatDate(order.createdAt)}</span>
              </div>
              <span className={getStatusClassName(order.status)}>
                {order.status.toUpperCase()}
              </span>
            </div>

            <div className={styles.orderItems}>
              {order.items && Array.isArray(order.items) && order.items.length > 0 ? (
                order.items.map((item) => (
                  <div key={item._id} className={styles.orderItem}>
                    <img
                      src={item.product?.images?.[0]?.url || item.product?.images?.[0] || '/placeholder-image.png'}
                      alt={item.product?.name || 'Product'}
                      className={styles.itemImage}
                    />
                    <div className={styles.itemDetails}>
                      <div className={styles.itemName}>{item.product?.name || 'Unknown Product'}</div>
                      <div className={styles.itemPrice}>
                        {formatCurrency(item.product?.price || 0)} x {item.quantity}
                      </div>
                      {item.selectedSize && (
                        <div className={styles.selectedSize}>Size: {item.selectedSize}</div>
                      )}
                      {item.selectedPlanter && (
                        <div className={styles.selectedPlanter}>Planter: {item.selectedPlanter}</div>
                      )}
                      {item.selectedPlanterColor && (
                        <div className={styles.selectedColor}>Color: {item.selectedPlanterColor}</div>
                      )}
                    </div>
                  </div>
                ))
              ) : (
                <div className={styles.noItems}>No items in this order</div>
              )}
            </div>

            <div className={styles.orderFooter}>
              <span className={styles.totalLabel}>Total</span>
              <span className={styles.totalAmount}>{formatCurrency(order.total)}</span>
            </div>
          </div>
        ))}
      </div>

      {pagination && pagination.pages && pagination.pages > 1 && (
        <div className={styles.pagination}>
          <button
            className={styles.pageButton}
            onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
            disabled={currentPage === 1}
          >
            Previous
          </button>
          
          {Array.from({ length: Math.max(0, pagination.pages || 0) }, (_, i) => i + 1).map(page => (
            <button
              key={page}
              className={`${styles.pageButton} ${
                page === currentPage ? styles.currentPage : ''
              }`}
              onClick={() => setCurrentPage(page)}
            >
              {page}
            </button>
          ))}

          <button
            className={styles.pageButton}
            onClick={() => setCurrentPage(prev => prev + 1)}
            disabled={currentPage >= (pagination.pages || 1)}
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}

export default Orders;
