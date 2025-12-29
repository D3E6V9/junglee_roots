import React, { useEffect, useState } from 'react';
import axios from '../utils/axiosConfig';
import io from 'socket.io-client';
import './ProductsTab.css';
import ProductForm from './ProductForm';

export default function ProductsTab() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('All Status');
  const [error, setError] = useState('');

  useEffect(() => {
    // Connect to WebSocket for real-time updates
    const socket = io(process.env.REACT_APP_API_URL || 'http://localhost:5000');

    socket.on('productCreated', (newProduct) => {
      setProducts(prev => [newProduct, ...prev]);
    });

    socket.on('productUpdated', (updatedProduct) => {
      setProducts(prev => prev.map(p => 
        p._id === updatedProduct._id ? updatedProduct : p
      ));
    });

    socket.on('productDeleted', (productId) => {
      setProducts(prev => prev.filter(p => p._id !== productId));
    });

    return () => socket.disconnect();
  }, []);

  const fetchProducts = async () => {
    setLoading(true);
    setError('');
    try {
      const query = new URLSearchParams({
        status: selectedStatus !== 'All Status' ? selectedStatus : '',
        search: searchTerm
      }).toString();

      const res = await axios.get(`/api/admin/products?${query}`);
      
      // Ensure products is an array
      let productsData = [];
      if (Array.isArray(res.data)) {
        productsData = res.data;
      } else if (res.data && typeof res.data === 'object') {
        productsData = res.data.products || res.data.data || [];
      }
      
      setProducts(productsData);
    } catch (error) {
      console.error('Error fetching products:', error);
      setError('Failed to fetch products');
      setProducts([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProducts();
  }, [selectedStatus, searchTerm]);

  const handleAddClick = (e) => {
    e.preventDefault();
    setEditingProduct(null);
    setShowForm(true);
  };

  const handleEditClick = (product) => {
    setEditingProduct(product);
    setShowForm(true);
  };

  const handleDeleteClick = async (productId) => {
    if (window.confirm('Are you sure you want to delete this product?')) {
      setError('');
      try {
        await axios.delete(`/api/admin/products/${productId}`);
      } catch (err) {
        setError(err.response?.data?.error || 'Failed to delete product');
      }
    }
  };

  const handleFormSave = async (productData) => {
    setShowForm(false);
    await fetchProducts();
  };

  const handleExport = async () => {
    try {
      const data = products.map(p => ({
        Name: p.name,
        Price: p.price,
        Stock: p.stock,
        Status: p.status
      }));

      const csvContent = "data:text/csv;charset=utf-8," + 
        Object.keys(data[0]).join(",") + "\n" +
        data.map(row => Object.values(row).join(",")).join("\n");

      const encodedUri = encodeURI(csvContent);
      const link = document.createElement("a");
      link.setAttribute("href", encodedUri);
      link.setAttribute("download", "products.csv");
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (err) {
      setError('Failed to export products');
    }
  };

  // Calculate stats
  const stats = [
    { 
      label: 'Total Products', 
      value: products.length,
      color: 'bg-blue-500'
    },
    { 
      label: 'On Sale', 
      value: products.filter(p => p.status === 'on-sale').length,
      color: 'bg-green-500'
    },
    { 
      label: 'Low Stock', 
      value: products.filter(p => p.stock < 20).length,
      color: 'bg-orange-500'
    }
  ];

  // Filter products
  const filteredProducts = products.filter(product => {
    const matchesSearch = product.name.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = selectedStatus === 'All Status' || product.status === selectedStatus;
    return matchesSearch && matchesStatus;
  });

  if (loading) {
    return (
      <div className="products-container">
        <div className="loading-spinner">Loading products...</div>
      </div>
    );
  }

  return (
    <div className="products-container">
      {/* Stats Cards */}
      <div className="stats-grid">
        {stats.map((stat, idx) => (
          <div key={idx} className="stat-card">
            <div className="stat-content">
              <p className="stat-label">{stat.label}</p>
              <p className="stat-value">{stat.value}</p>
            </div>
            <div className={`stat-icon ${stat.color}`}>
              {idx === 0 ? '📦' : idx === 1 ? '🎯' : '⚠️'}
            </div>
          </div>
        ))}
      </div>

      {/* Main Content Card */}
      <div className="products-card">
        {/* Toolbar */}
        <div className="products-toolbar">
          <div className="toolbar-top">
            <div className="search-container">
              <svg className="search-icon" width="20" height="20" viewBox="0 0 20 20" fill="none">
                <circle cx="8" cy="8" r="7" stroke="currentColor" strokeWidth="2"/>
                <path d="M14 14l5 5" stroke="currentColor" strokeWidth="2"/>
              </svg>
              <input
                type="text"
                placeholder="Search products..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="search-input"
              />
            </div>

            <div className="toolbar-actions">
              <select
                value={selectedStatus}
                onChange={(e) => setSelectedStatus(e.target.value)}
                className="filter-select"
              >
                <option value="All Status">All Status</option>
                <option value="active">Active</option>
                <option value="on-sale">On Sale</option>
              </select>

              <button onClick={handleExport} className="btn btn-secondary">
                <span>⬇️</span> Export
              </button>

              <button onClick={handleAddClick} className="btn btn-primary">
                <span>➕</span> Add Product
              </button>
            </div>
          </div>
        </div>

        {/* Error Message */}
        {error && (
          <div className="error-banner">
            <span className="error-icon">⚠️</span>
            <span>{error}</span>
          </div>
        )}

        {/* Table */}
        <div className="table-wrapper">
          <table className="products-table">
            <thead>
              <tr>
                <th>Product</th>
                <th>Price</th>
                <th>Stock</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {Array.isArray(filteredProducts) && filteredProducts.length > 0 ? (
                filteredProducts.map(product => (
                  <tr key={product._id} className="table-row">
                    <td className="product-cell">
                      <div className="product-wrapper">
                        <div className="product-image">
                          {product.image_url ? (
                            <img 
                              src={product.image_url} 
                              alt={product.name}
                            />
                          ) : (
                            <div className="image-placeholder">📦</div>
                          )}
                        </div>
                        <div className="product-details">
                          <div className="product-name">{product.name}</div>
                        </div>
                      </div>
                    </td>
                    <td className="price-cell">
                      <span className="price">${product.price.toFixed(2)}</span>
                    </td>
                    <td>
                      <span className={`stock-badge ${
                        product.stock === 0 ? 'stock-empty' :
                        product.stock < 20 ? 'stock-low' :
                        'stock-normal'
                      }`}>
                        {product.stock}
                      </span>
                    </td>
                    <td>
                      <span className={`status-badge status-${product.status}`}>
                        {product.status}
                      </span>
                    </td>
                    <td className="actions-cell">
                      <button
                        onClick={() => handleEditClick(product)}
                        className="action-btn edit-btn"
                        title="Edit product"
                      >
                        ✏️
                      </button>
                      <button
                        onClick={() => handleDeleteClick(product._id)}
                        className="action-btn delete-btn"
                        title="Delete product"
                      >
                        🗑️
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="5" className="empty-state">
                    <p>No products found</p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Footer */}
        <div className="table-footer">
          <p className="footer-text">
            Showing <strong>{filteredProducts.length}</strong> of <strong>{products.length}</strong> products
          </p>
        </div>
      </div>

      {/* Product Form Modal */}
      {showForm && (
        <div className="modal-overlay active">
          <div className="modal-content">
            <button 
              className="modal-close"
              onClick={() => setShowForm(false)}
            >
              ✕
            </button>
            <ProductForm 
              product={editingProduct}
              onClose={() => setShowForm(false)}
              onSave={handleFormSave}
            />
          </div>
        </div>
      )}
    </div>
  );
}