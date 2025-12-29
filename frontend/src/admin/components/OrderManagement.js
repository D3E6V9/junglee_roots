import React, { useState, useEffect, useRef } from 'react';
import axios from '../../utils/axiosConfig';
import '../styles/OrderManagement.css';
import { io } from 'socket.io-client';

export default function OrderManagement({ orders: initialOrders = [], loading: initialLoading = false, error: initialError = null }) {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [orders, setOrders] = useState(initialOrders);
  const [loading, setLoading] = useState(initialLoading);
  const [error, setError] = useState(initialError);
  const [statusUpdateLoading, setStatusUpdateLoading] = useState({});
  const [statusUpdateError, setStatusUpdateError] = useState({});
  const [statusDropdownOpen, setStatusDropdownOpen] = useState({});
  const [successMessage, setSuccessMessage] = useState({});
  const dropdownRefs = useRef({});
  
  // Handle clicks outside dropdown to close it
  useEffect(() => {
    const handleClickOutside = (event) => {
      Object.keys(dropdownRefs.current).forEach(orderId => {
        const ref = dropdownRefs.current[orderId];
        if (ref && !ref.contains(event.target)) {
          setStatusDropdownOpen(prev => ({ ...prev, [orderId]: false }));
        }
      });
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);
  
  // Socket.io listener for real-time admin updates
  useEffect(() => {
    const socket = io();
    
    socket.on('order_status_updated', (data) => {
      console.log('🔔 Order status updated via socket:', data);
      setOrders(prevOrders => 
        prevOrders.map(order => 
          order.id === data.orderId ? { ...order, status: data.status } : order
        )
      );
    });
    
    return () => socket.disconnect();
  }, []);

  // Fetch orders if not provided as props
  useEffect(() => {
    const transformOrders = (ordersList) => {
      const flattenedOrders = [];
      if (Array.isArray(ordersList)) {
        ordersList.forEach(order => {
          if (order.items && Array.isArray(order.items)) {
            order.items.forEach((item, idx) => {
              flattenedOrders.push({
                id: order._id || order.orderId || `order-${idx}`,
                orderReference: order.orderReference || order._id,
                user: typeof order.user === 'string' ? order.user : (order.user?.name || 'Guest'),
                email: typeof order.user === 'string' ? '' : (order.user?.email || ''),
                phone: typeof order.user === 'string' ? '' : (order.user?.phone || ''),
                product: item.product?.name || item.name || 'N/A',
                size: item.selectedSize || item.size || '-',
                planterType: item.selectedPlanter || item.planter_type || '-',
                color: item.selectedPlanterColor || item.color || '-',
                quantity: item.quantity || 1,
                price: typeof item.price === 'number' ? item.price : parseFloat(item.price) || 0,
                date: new Date(order.createdAt).toLocaleString(),
                status: (order.status || 'pending').toLowerCase()
              });
            });
          }
        });
      }
      return flattenedOrders;
    };

    if (initialOrders && initialOrders.length > 0) {
      setOrders(transformOrders(initialOrders));
      return;
    }

    const fetchOrders = async () => {
      setLoading(true);
      setError(null);
      try {
        const response = await axios.get('/api/admin/orders');
        const payload = response.data || response;
        const ordersList = payload.data || payload;
        setOrders(transformOrders(ordersList));
      } catch (err) {
        console.error('Failed to fetch orders:', err);
        setError('Failed to load orders');
      } finally {
        setLoading(false);
      }
    };

    fetchOrders();
  }, [initialOrders]);

  const handleStatusUpdate = async (orderId, newStatus) => {
    try {
      setStatusUpdateLoading(prev => ({ ...prev, [orderId]: true }));
      setStatusUpdateError(prev => ({ ...prev, [orderId]: null }));
      
      console.log('📤 Sending update request:', { orderId, newStatus });
      
      const response = await axios.put(`/api/admin/orders/${orderId}/status`, {
        status: newStatus
      });
      
      console.log('✅ Update response:', response.data);
      
      if (!response.data) {
        throw new Error('No response data from server');
      }
      
      // Update local state with the returned data
      setOrders(prevOrders =>
        prevOrders.map(order =>
          order.id === orderId ? { ...order, status: response.data.order?.status || newStatus } : order
        )
      );
      
      // Show success message
      setSuccessMessage(prev => ({ ...prev, [orderId]: `Status updated to ${newStatus.toUpperCase()}` }));
      setTimeout(() => {
        setSuccessMessage(prev => ({ ...prev, [orderId]: null }));
      }, 3000);
      
      // Close dropdown
      setStatusDropdownOpen(prev => ({ ...prev, [orderId]: false }));
      
      console.log('✅ Order status updated successfully:', response.data);
    } catch (err) {
      console.error('❌ Error updating order status:', {
        error: err.message,
        status: err.response?.status,
        data: err.response?.data,
        orderId,
        newStatus
      });
      setStatusUpdateError(prev => ({ 
        ...prev, 
        [orderId]: err.response?.data?.error || err.message || 'Failed to update status' 
      }));
      setTimeout(() => {
        setStatusUpdateError(prev => ({ ...prev, [orderId]: null }));
      }, 3000);
    } finally {
      setStatusUpdateLoading(prev => ({ ...prev, [orderId]: false }));
    }
  };

  const filteredOrders = orders.filter(order => {
    const userName = typeof order.user === 'string' ? order.user : (order.user?.name || '');
    const orderRef = typeof order.orderReference === 'string' ? order.orderReference : (order.orderReference?.toString() || '');
    
    const matchesSearch = (userName && userName.toLowerCase().includes(searchTerm.toLowerCase())) ||
                         (order.email && order.email.toLowerCase().includes(searchTerm.toLowerCase())) ||
                         (orderRef && orderRef.toLowerCase().includes(searchTerm.toLowerCase()));
    const matchesFilter = filterStatus === 'all' || order.status === filterStatus;
    return matchesSearch && matchesFilter;
  });

  const getStatusColor = (status) => {
    switch(status) {
      case 'delivered': return 'status-badge status-completed';
      case 'pending': return 'status-badge status-pending';
      case 'shipped': return 'status-badge status-shipped';
      case 'processing': return 'status-badge status-processing';
      case 'cancelled': return 'status-badge status-cancelled';
      default: return 'status-badge status-default';
    }
  };

  // Only count revenue from delivered (completed) orders
  const totalRevenue = Array.isArray(orders) ? orders
    .filter(o => o.status === 'delivered')
    .reduce((sum, order) => sum + (parseFloat(order.price) || 0), 0) : 0;
  const pendingOrders = Array.isArray(orders) ? orders.filter(o => o.status === 'pending').length : 0;
  const shippedOrders = Array.isArray(orders) ? orders.filter(o => o.status === 'shipped').length : 0;
  const completedOrders = Array.isArray(orders) ? orders.filter(o => o.status === 'delivered').length : 0;

  if (loading) {
    return (
      <div className="order-management-loading">
        <p>Loading orders...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="order-management-error">
        <p>{error}</p>
      </div>
    );
  }

  // Helper to format numbers as INR with `Rs.` prefix and en-IN grouping
  const formatINR = (value) => {
    try {
      const num = typeof value === 'number' ? value : parseFloat(value) || 0;
      return `Rs. ${num.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    } catch (e) {
      return `Rs. ${Number(value || 0).toFixed(2)}`;
    }
  };

  return (
    <div className="order-management-container">
      {/* Header */}
      <div className="order-management-header">
        <h1 className="order-management-title">Order Management</h1>
        <p className="order-management-subtitle">Manage and track all your plant orders</p>
      </div>

      {/* Stats Cards */}
      <div className="stats-grid">
        <div className="stat-card stat-card-primary">
          <div className="stat-card-content">
            <div className="stat-info">
              <p className="stat-label">Total Orders</p>
              <p className="stat-value">{orders.length}</p>
            </div>
            <div className="stat-icon">📦</div>
          </div>
        </div>

        <div className="stat-card stat-card-warning">
          <div className="stat-card-content">
            <div className="stat-info">
              <p className="stat-label">Pending</p>
              <p className="stat-value">{pendingOrders}</p>
            </div>
            <div className="stat-icon">⏳</div>
          </div>
        </div>

        <div className="stat-card stat-card-info">
          <div className="stat-card-content">
            <div className="stat-info">
              <p className="stat-label">Shipped</p>
              <p className="stat-value">{shippedOrders}</p>
            </div>
            <div className="stat-icon">🚚</div>
          </div>
        </div>

        <div className="stat-card stat-card-success">
          <div className="stat-card-content">
            <div className="stat-info">
              <p className="stat-label">Completed</p>
              <p className="stat-value">{completedOrders}</p>
            </div>
            <div className="stat-icon">✓</div>
          </div>
        </div>

        <div className="stat-card stat-card-emerald">
          <div className="stat-card-content">
            <div className="stat-info">
              <p className="stat-label">Total Revenue</p>
              <p className="stat-value">{typeof totalRevenue === 'number' ? formatINR(totalRevenue) : 'Rs. 0.00'}</p>
            </div>
            <div className="stat-icon">💰</div>
          </div>
        </div>
      </div>

      {/* Search and Filter Bar */}
      <div className="search-filter-bar">
        <div className="search-input-wrapper">
          <span className="search-icon">🔍</span>
          <input
            type="text"
            placeholder="Search by name, email, or order ID..."
            className="search-input"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <div className="filter-wrapper">
          <span className="filter-icon">⚙️</span>
          <select
            className="filter-select"
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
          >
            <option value="all">All Status</option>
            <option value="pending">Pending</option>
            <option value="processing">Processing</option>
            <option value="shipped">Shipped</option>
            <option value="delivered">Delivered</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>
      </div>

      {/* Orders Grid */}
      <div className="orders-grid">
        {filteredOrders.map((order) => (
          <div key={order.id} className="order-card">
            <div className="order-card-body">
              <div className="order-card-content">
                {/* Left Section - Customer Info */}
                <div className="order-left-section">
                  <div className="order-header-row">
                    <div className="customer-info">
                      <h3 className="customer-name">{typeof order.user === 'object' && order.user !== null ? (order.user.name || 'Guest') : (order.user || 'Guest')}</h3>
                      <div className="contact-details">
                        <div className="contact-item">
                          <span className="contact-icon">✉️</span>
                          <span>{typeof order.email === 'object' && order.email !== null ? (order.email.email || '') : (order.email || '')}</span>
                        </div>
                        <div className="contact-item">
                          <span className="contact-icon">📞</span>
                          <span>{typeof order.phone === 'object' && order.phone !== null ? (order.phone.phone || '') : (order.phone || '')}</span>
                        </div>
                      </div>
                    </div>
                    <span className={getStatusColor(order.status)}>
                      {order.status.toUpperCase()}
                    </span>
                  </div>
                  <p className="order-id">{order.orderReference}</p>
                </div>

                {/* Middle Section - Order Details */}
                <div className="order-middle-section">
                  <div className="order-details-grid">
                    <div className="order-detail">
                      <p className="detail-label">Product</p>
                      <p className="detail-value">{order.product || 'N/A'}</p>
                    </div>
                    <div className="order-detail">
                      <p className="detail-label">Size</p>
                      <p className="detail-value">{order.size && order.size !== '-' ? order.size : 'Not specified'}</p>
                    </div>
                    <div className="order-detail">
                      <p className="detail-label">Planter Type</p>
                      <p className="detail-value">{order.planterType && order.planterType !== '-' ? order.planterType : 'Not specified'}</p>
                    </div>
                    <div className="order-detail">
                      <p className="detail-label">Color</p>
                      <p className="detail-value">{order.color && order.color !== '-' ? order.color : 'Not specified'}</p>
                    </div>
                    <div className="order-detail">
                      <p className="detail-label">Quantity</p>
                      <p className="detail-value">{order.quantity} item(s)</p>
                    </div>
                  </div>
                </div>

                {/* Right Section - Price & Date */}
                <div className="order-right-section">
                  <p className="order-price">{typeof order.price === 'number' ? formatINR(order.price) : 'Rs. 0.00'}</p>
                  <div className="order-date">
                    <span className="date-icon">📅</span>
                    <span>{order.date}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Status Messages */}
            {statusUpdateError[order.id] && (
              <div className="order-error-message">
                ❌ {statusUpdateError[order.id]}
              </div>
            )}
            {successMessage[order.id] && (
              <div className="order-success-message">
                ✅ {successMessage[order.id]}
              </div>
            )}

            {/* Action Bar */}
            <div className="order-card-actions">
              {/* Status Dropdown Container */}
              <div 
                className="status-dropdown-container"
                ref={(el) => {
                  if (el) dropdownRefs.current[order.id] = el;
                }}
              >
                <button 
                  className="action-btn action-btn-secondary"
                  onClick={() => {
                    console.log('🔧 Update button clicked for order:', order.id);
                    setStatusDropdownOpen(prev => {
                      const newState = { ...prev, [order.id]: !prev[order.id] };
                      console.log('📌 Dropdown state updated:', newState);
                      return newState;
                    });
                  }}
                  disabled={statusUpdateLoading[order.id]}
                  type="button"
                >
                  {statusUpdateLoading[order.id] ? '⏳ Updating...' : 'Update Orders'}
                </button>
                
                {/* Dropdown Menu */}
                {statusDropdownOpen[order.id] && (
                  <div className="status-dropdown-menu">
                    {['pending', 'processing', 'shipped', 'delivered', 'cancelled'].map(status => (
                      <button
                        key={status}
                        type="button"
                        className={`status-dropdown-item ${order.status === status ? 'active' : ''}`}
                        onClick={() => handleStatusUpdate(order.id, status)}
                        disabled={statusUpdateLoading[order.id] || order.status === status}
                      >
                        <span className="status-icon">
                          {status === 'pending' && '⏳'}
                          {status === 'processing' && '⚙️'}
                          {status === 'shipped' && '🚚'}
                          {status === 'delivered' && '✅'}
                          {status === 'cancelled' && '❌'}
                        </span>
                        <span className="status-text">{status.charAt(0).toUpperCase() + status.slice(1)}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Empty State */}
      {filteredOrders.length === 0 && (
        <div className="empty-state">
          <p className="empty-state-icon">📦</p>
          <p className="empty-state-text">No orders found matching your criteria</p>
        </div>
      )}
    </div>
  );
}
