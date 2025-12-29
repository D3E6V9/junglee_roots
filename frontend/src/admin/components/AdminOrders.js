import React, { useState, useEffect, useRef } from 'react';
import axios from '../../utils/axiosConfig';
import { io } from 'socket.io-client';
import { Table, Pagination, Form, InputGroup, Badge, Button } from 'react-bootstrap';
import '../styles/AdminOrders.css';

const getStatusBadge = (status) => {
    const variants = {
        pending: 'warning',
        processing: 'info',
        shipped: 'primary',
        delivered: 'success',
        cancelled: 'danger'
    };
    return <Badge bg={variants[status] || 'secondary'}>{status}</Badge>;
};

const AdminOrders = () => {
    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(true);
    const [filter, setFilter] = useState('all');
        const [showProductDetails, setShowProductDetails] = useState({});
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [searchQuery, setSearchQuery] = useState('');
    const [sort, setSort] = useState('createdAt:desc');

    useEffect(() => {
        fetchOrders();
    }, [filter, page, searchQuery, sort]);

    // Socket for real-time orders
    const socketRef = useRef(null);
    useEffect(() => {
        try {
            const backend = process.env.REACT_APP_API_URL || 'http://localhost:5000';
            socketRef.current = io(backend, { transports: ['websocket'], reconnectionAttempts: 3 });
            socketRef.current.on('connect', () => {
                console.log('Admin socket connected');
            });
            socketRef.current.on('order_created', (data) => {
                // Refresh the list to include the new order
                fetchOrders();
                // Optionally show a brief notification
                console.log('New order created:', data);
            });
        } catch (e) {
            console.warn('Socket init failed:', e.message);
        }

        return () => {
            try { socketRef.current?.disconnect(); } catch (e) {}
        };
    }, []);

    const fetchOrders = async () => {
        try {
            const response = await axios.get('/api/admin/orders', {
                params: {
                    filter,
                    page,
                    q: searchQuery,
                    sort
                }
            });
            setOrders(response.data.data || []);
            setTotalPages(Math.ceil(response.data.meta?.total / response.data.meta?.limit) || 1);
        } catch (err) {
            console.error('Failed to fetch orders:', err);
        } finally {
            setLoading(false);
        }
    };

    if (loading) {
        return <div className="text-center p-4">Loading orders...</div>;
    }

    return (
        <div className="admin-orders">
            <div className="filters-container mb-4">
                <Form.Group className="me-3">
                    <Form.Label>Filter Status</Form.Label>
                    <Form.Select 
                        value={filter}
                        onChange={(e) => setFilter(e.target.value)}
                    >
                        <option value="all">All Orders</option>
                        <option value="pending">Pending</option>
                        <option value="processing">Processing</option>
                        <option value="shipped">Shipped</option>
                        <option value="delivered">Delivered</option>
                        <option value="cancelled">Cancelled</option>
                    </Form.Select>
                </Form.Group>

                <Form.Group className="me-3">
                    <Form.Label>Sort By</Form.Label>
                    <Form.Select
                        value={sort}
                        onChange={(e) => setSort(e.target.value)}
                    >
                        <option value="createdAt:desc">Newest First</option>
                        <option value="createdAt:asc">Oldest First</option>
                        <option value="total:desc">Highest Amount</option>
                        <option value="total:asc">Lowest Amount</option>
                    </Form.Select>
                </Form.Group>

                <Form.Group className="flex-grow-1">
                    <Form.Label>Search</Form.Label>
                    <Form.Control
                        type="text"
                        placeholder="Search orders..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                    />
                </Form.Group>
            </div>

            <Table responsive striped bordered hover>
                <thead>
                    <tr>
                        <th>Order ID</th>
                        <th>Customer Info</th>
                        <th>Product Name</th>
                        <th>Product Details</th>
                        <th>Size</th>
                        <th>Plant Size (cm)</th>
                        <th>Planter Type</th>
                        <th>Color</th>
                        <th>Quantity</th>
                        <th>Price</th>
                        <th>Status</th>
                        <th>Date</th>
                    </tr>
                </thead>
                <tbody>
                    {orders.length === 0 ? (
                        <tr>
                            <td colSpan={12} className="text-center">No orders found</td>
                        </tr>
                    ) : (
                        orders.flatMap(order => 
                            order.items.map((item, idx) => (
                                <tr key={`${order.orderId}-${idx}`}>
                                        <td>
                                            <div className="order-id">{order.orderReference || order.orderId}</div>
                                            <div className="payment-status">
                                                Payment: {order.paymentStatus || 'Pending'}
                                            </div>
                                        </td>
                                        <td className="customer-info">
                                            <div className="name">{order.user?.name || 'Guest'}</div>
                                            {order.user?.email && (
                                                <div className="email">
                                                    <i className="bi bi-envelope"></i> {order.user.email}
                                                </div>
                                            )}
                                            {order.user?.phone && (
                                                <div className="contact">
                                                    <i className="bi bi-telephone"></i> {order.user.phone}
                                                </div>
                                            )}
                                            {(order.user?.address || order.shippingAddress) && (
                                                <div className="address">
                                                    <i className="bi bi-geo-alt"></i> {order.shippingAddress || order.user.address}
                                                </div>
                                            )}
                                        </td>
                                        <td className="product-name-column">
                                            <div className="product-name-bold">{item.name || 'N/A'}</div>
                                        </td>
                                        <td className="product-details">
                                            {item.productDetails && (
                                                <div className="product-info">
                                                    {item.productDetails.description}
                                                </div>
                                            )}
                                            <Button 
                                                variant="link" 
                                                size="sm"
                                                onClick={() => setShowProductDetails({
                                                    ...showProductDetails,
                                                    [order.orderId + idx]: !showProductDetails[order.orderId + idx]
                                                })}
                                            >
                                                {showProductDetails[order.orderId + idx] ? 'Less details' : 'More details'}
                                            </Button>
                                            {showProductDetails[order.orderId + idx] && item.productDetails && (
                                                <div className="full-product-details">
                                                    <p>{item.productDetails.fullDescription}</p>
                                                    <p>SKU: {item.productDetails.sku}</p>
                                                    <p>Category: {item.productDetails.category}</p>
                                                </div>
                                            )}
                                        </td>
                                        <td className="size">
                                            {item.selectedSize || (item.productDetails?.size) || '-'}
                                        </td>
                                        <td className="plant-size">
                                            {item.productDetails?.plantSize ? `${item.productDetails.plantSize} cm` : '-'}
                                        </td>
                                        <td className="planter">
                                            {item.selectedPlanter || (item.productDetails?.planterType) || '-'}
                                        </td>
                                        <td className="color">
                                            {item.selectedPlanterColor || (item.productDetails?.color) || '-'}
                                        </td>
                                        <td className="quantity text-center">{item.quantity}</td>
                                        <td className="price text-right">
                                            Rs. {(item.price || 0).toFixed(2)}
                                            {order.subtotal && (
                                                <div className="subtotal text-muted">
                                                    Subtotal: ${order.subtotal.toFixed(2)}
                                                </div>
                                            )}
                                        </td>
                                        <td className="status">
                                            {getStatusBadge(order.status || 'pending')}
                                        </td>
                                        <td className="date">
                                            {new Date(order.createdAt).toLocaleString()}
                                        </td>
                                </tr>
                            ))
                        )
                    )}
                </tbody>
            </Table>

            {totalPages > 1 && (
                <div className="d-flex justify-content-center mt-4">
                    <Pagination>
                        {[...Array(totalPages)].map((_, index) => (
                            <Pagination.Item
                                key={index + 1}
                                active={index + 1 === page}
                                onClick={() => setPage(index + 1)}
                            >
                                {index + 1}
                            </Pagination.Item>
                        ))}
                    </Pagination>
                </div>
            )}
        </div>
    );
};

export default AdminOrders;