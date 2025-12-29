import React, { useState, useEffect, useCallback } from 'react';
import axios from '../../utils/axiosConfig';
import '../styles/AdminCustomers.css';

const AdminCustomers = () => {
    const [customers, setCustomers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [filter, setFilter] = useState('all');
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [searchQuery, setSearchQuery] = useState('');
    const [deleting, setDeleting] = useState(null);
    const [successMessage, setSuccessMessage] = useState('');
    const [errorMessage, setErrorMessage] = useState('');

    const fetchCustomers = useCallback(async () => {
        setLoading(true);
        try {
            const resp = await axios.get('/api/admin/customers', {
                params: { filter, page, q: searchQuery }
            });
            const { data, meta } = resp.data;
            setCustomers(data || []);
            setTotalPages(Math.ceil(meta?.total / meta?.limit) || 1);
        } catch (err) {
            console.error('Error fetching customers', err);
            setCustomers([]);
            setTotalPages(1);
        } finally {
            setLoading(false);
        }
    }, [filter, page, searchQuery]);

    useEffect(() => {
        fetchCustomers();
    }, [fetchCustomers]);

    // Calculate stats
    const totalCustomers = customers.length;
    const totalOrders = customers.reduce((sum, c) => sum + (c.totalOrders || 0), 0);
    const activeCustomers = customers.filter(c => !c.isGuest).length;

    const getStatusBadgeColor = (customer) => {
        if (customer.isGuest) return 'badge-inactive';
        if (customer.totalOrders > 5) return 'badge-vip';
        return 'badge-active';
    };

    const getStatusLabel = (customer) => {
        if (customer.isGuest) return 'INACTIVE';
        if (customer.totalOrders > 5) return 'VIP';
        return 'ACTIVE';
    };

    const getCustomerInitial = (name) => {
        return (name || 'C').charAt(0).toUpperCase();
    };

    const handleDeleteCustomer = async (customerId, customerEmail) => {
        if (!window.confirm(`Are you sure you want to delete customer "${customerEmail}"? This action cannot be undone.`)) {
            return;
        }

        setDeleting(customerId);
        setErrorMessage('');
        setSuccessMessage('');
        try {
            await axios.delete(`/api/admin/customers/${customerId}`);
            setCustomers(customers.filter(c => c._id !== customerId));
            setSuccessMessage(`Customer "${customerEmail}" deleted successfully`);
            // Auto-clear success message after 4 seconds
            setTimeout(() => setSuccessMessage(''), 4000);
        } catch (err) {
            console.error('Error deleting customer:', err);
            const errorMsg = err.response?.data?.error || err.message || 'Failed to delete customer';
            setErrorMessage(`Error: ${errorMsg}`);
            // Auto-clear error message after 5 seconds
            setTimeout(() => setErrorMessage(''), 5000);
        } finally {
            setDeleting(null);
        }
    };

    if (loading) {
        return (
            <div className="admin-customers-loading">
                <div className="loading-spinner"></div>
                <p>Loading customers...</p>
            </div>
        );
    }

    return (
        <div className="admin-customers">
            {/* Header */}
            <div className="customers-header">
                <h1 className="customers-title">Customer Management</h1>
                <p className="customers-subtitle">Manage and track your customer relationships</p>
            </div>

            {/* Success Message */}
            {successMessage && (
                <div className="alert alert-success" style={{
                    padding: '12px 16px',
                    marginBottom: '16px',
                    backgroundColor: '#d1fae5',
                    color: '#065f46',
                    border: '1px solid #6ee7b7',
                    borderRadius: '8px',
                    fontSize: '0.9rem',
                    fontWeight: '500'
                }}>
                    ✅ {successMessage}
                </div>
            )}

            {/* Error Message */}
            {errorMessage && (
                <div className="alert alert-error" style={{
                    padding: '12px 16px',
                    marginBottom: '16px',
                    backgroundColor: '#fee2e2',
                    color: '#991b1b',
                    border: '1px solid #fca5a5',
                    borderRadius: '8px',
                    fontSize: '0.9rem',
                    fontWeight: '500'
                }}>
                    ❌ {errorMessage}
                </div>
            )}

            {/* Stats Cards */}
            <div className="stats-grid">
                <div className="stat-card stat-card-primary">
                    <div className="stat-content">
                        <p className="stat-label">Total Customers</p>
                        <p className="stat-value">{totalCustomers}</p>
                    </div>
                    <div className="stat-icon stat-icon-primary">👥</div>
                </div>

                <div className="stat-card stat-card-success">
                    <div className="stat-content">
                        <p className="stat-label">Total Orders</p>
                        <p className="stat-value">{totalOrders}</p>
                    </div>
                    <div className="stat-icon stat-icon-success">📦</div>
                </div>

                <div className="stat-card stat-card-accent">
                    <div className="stat-content">
                        <p className="stat-label">Active Customers</p>
                        <p className="stat-value">{activeCustomers}</p>
                    </div>
                    <div className="stat-icon stat-icon-accent">📈</div>
                </div>
            </div>

            {/* Search and Filter Section */}
            <div className="search-filter-container">
                <div className="search-wrapper">
                    <svg className="search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <circle cx="11" cy="11" r="8"></circle>
                        <path d="m21 21-4.35-4.35"></path>
                    </svg>
                    <input
                        type="text"
                        placeholder="Search customers by name or email..."
                        value={searchQuery}
                        onChange={(e) => { setSearchQuery(e.target.value); setPage(1); }}
                        className="search-input"
                    />
                </div>

                <div className="filter-wrapper">
                    <svg className="filter-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"></polygon>
                    </svg>
                    <select
                        value={filter}
                        onChange={(e) => { setFilter(e.target.value); setPage(1); }}
                        className="filter-select"
                    >
                        <option value="all">All Customers</option>
                        <option value="logged_in">Active Users</option>
                        <option value="guest">Inactive Users</option>
                    </select>
                </div>
            </div>

            {/* Customers Table */}
            <div className="table-container">
                <div className="table-wrapper">
                    <table className="customers-table">
                        <thead>
                            <tr className="table-header">
                                <th className="th-customer">Customer</th>
                                <th className="th-status">Status</th>
                                <th className="th-orders">Total Orders</th>
                                <th className="th-lastorder">Last Order</th>
                                <th className="th-actions">Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {customers.length === 0 ? (
                                <tr className="table-empty">
                                    <td colSpan={5} className="empty-message">No customers found</td>
                                </tr>
                            ) : (
                                customers.map(c => (
                                    <tr key={c.id || c._id} className="table-row">
                                        <td className="td-customer">
                                            <div className="customer-info">
                                                <div className="customer-avatar">
                                                    {getCustomerInitial(c.name)}
                                                </div>
                                                <div className="customer-details">
                                                    <p className="customer-name">{c.name || '—'}</p>
                                                    <p className="customer-email">{c.email || '—'}</p>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="td-status">
                                            <span className={`status-badge ${getStatusBadgeColor(c)}`}>
                                                {getStatusLabel(c)}
                                            </span>
                                        </td>
                                        <td className="td-orders">
                                            <span className="orders-badge">
                                                📦 {c.totalOrders || 0}
                                            </span>
                                        </td>
                                        <td className="td-lastorder">
                                            {c.lastOrder ? (
                                                <span className="date-badge">
                                                    📅 {new Date(c.lastOrder).toLocaleDateString('en-US', {
                                                        month: 'numeric',
                                                        day: 'numeric',
                                                        year: 'numeric'
                                                    })}
                                                </span>
                                            ) : (
                                                <span className="date-empty">—</span>
                                            )}
                                        </td>
                                        <td className="td-actions">
                                            <button
                                                className="action-btn delete-btn"
                                                onClick={() => handleDeleteCustomer(c._id, c.email)}
                                                disabled={deleting === c._id}
                                                title="Delete customer"
                                            >
                                                {deleting === c._id ? '⏳...' : '🗑️ Delete'}
                                            </button>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Results Info */}
            <div className="results-info">
                Showing {customers.length} of {totalCustomers} customers
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
                <div className="pagination-container">
                    {Array.from({ length: totalPages }).map((_, i) => (
                        <button
                            key={i}
                            onClick={() => setPage(i + 1)}
                            className={`pagination-button ${i + 1 === page ? 'active' : ''}`}
                        >
                            {i + 1}
                        </button>
                    ))}
                </div>
            )}
        </div>
    );
};

export default AdminCustomers;