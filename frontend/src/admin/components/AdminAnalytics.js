import React, { useState, useEffect, useRef } from 'react';
import {
  LineChart, Line, BarChart, Bar, PieChart, Pie, Cell,
  FunnelChart, Funnel, LabelList,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer
} from 'recharts';
import { io } from 'socket.io-client';
import './AdminAnalytics.css';
import axios from '../../utils/axiosConfig';
import { downloadChart, downloadChartDataAsCSV } from '../utils/chartDownload';

/**
 * Monthly Revenue Trend Chart (Line Chart)
 */
export function MonthlyRevenueChart({ data = [], isLoading = false }) {
  const chartRef = useRef(null);

  const handleDownload = async () => {
    if (chartRef.current) {
      await downloadChart(chartRef.current, 'monthly-revenue-trend', 'png');
    }
  };

  const handleDownloadCSV = () => {
    if (data.length > 0) {
      downloadChartDataAsCSV(data, 'monthly-revenue-data');
    }
  };

  return (
    <div className="analytics-card" ref={chartRef}>
      <div className="analytics-header">
        <div>
          <h3>📈 Monthly Revenue Trend</h3>
          <p className="subtitle">Revenue over the selected period</p>
        </div>
        <div className="chart-actions">
          <button className="download-btn" onClick={handleDownload} title="Download as PNG">
            📥 PNG
          </button>
          <button className="download-btn" onClick={handleDownloadCSV} title="Download as CSV">
            📊 CSV
          </button>
        </div>
      </div>
      {isLoading ? (
        <div className="loader">Loading revenue data...</div>
      ) : data.length > 0 ? (
        <ResponsiveContainer width="100%" height={300}>
          <LineChart data={data} margin={{ top: 5, right: 30, left: 0, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="month" />
            <YAxis />
            <Tooltip formatter={(value) => `Rs. ${Number(value).toLocaleString()}`} />
            <Legend />
            <Line 
              type="monotone" 
              dataKey="revenue" 
              stroke="#4ecdc4" 
              strokeWidth={2}
              dot={{ fill: '#4ecdc4', r: 5 }}
              activeDot={{ r: 7 }}
              name="Revenue"
            />
          </LineChart>
        </ResponsiveContainer>
      ) : (
        <div className="no-data">No revenue data available</div>
      )}
    </div>
  );
}

/**
 * Orders Count Per Month Chart (Bar Chart)
 */
export function OrdersCountChart({ data = [], isLoading = false }) {
  const chartRef = useRef(null);

  const handleDownload = async () => {
    if (chartRef.current) {
      await downloadChart(chartRef.current, 'orders-per-month', 'png');
    }
  };

  const handleDownloadCSV = () => {
    if (data.length > 0) {
      downloadChartDataAsCSV(data, 'orders-per-month-data');
    }
  };

  return (
    <div className="analytics-card" ref={chartRef}>
      <div className="analytics-header">
        <div>
          <h3>📊 Orders per Month</h3>
          <p className="subtitle">Order volume trends</p>
        </div>
        <div className="chart-actions">
          <button className="download-btn" onClick={handleDownload} title="Download as PNG">
            📥 PNG
          </button>
          <button className="download-btn" onClick={handleDownloadCSV} title="Download as CSV">
            📊 CSV
          </button>
        </div>
      </div>
      {isLoading ? (
        <div className="loader">Loading orders data...</div>
      ) : data.length > 0 ? (
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={data} margin={{ top: 5, right: 30, left: 0, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="month" />
            <YAxis />
            <Tooltip />
            <Legend />
            <Bar dataKey="totalOrders" fill="#45b7d1" name="Total Orders" />
            <Bar dataKey="completedOrders" fill="#27AE60" name="Completed" />
            <Bar dataKey="cancelledOrders" fill="#E74C3C" name="Cancelled" />
          </BarChart>
        </ResponsiveContainer>
      ) : (
        <div className="no-data">No orders data available</div>
      )}
    </div>
  );
}

/**
 * Top 5 Selling Products Chart (Horizontal Bar Chart)
 */
export function TopProductsChart({ data = [], isLoading = false }) {
  const chartRef = useRef(null);

  const handleDownload = async () => {
    if (chartRef.current) {
      await downloadChart(chartRef.current, 'top-selling-products', 'png');
    }
  };

  const handleDownloadCSV = () => {
    if (data.length > 0) {
      downloadChartDataAsCSV(data, 'top-products-data');
    }
  };

  return (
    <div className="analytics-card" ref={chartRef}>
      <div className="analytics-header">
        <div>
          <h3>🏆 Top 5 Selling Products</h3>
          <p className="subtitle">Best performers by units sold</p>
        </div>
        <div className="chart-actions">
          <button className="download-btn" onClick={handleDownload} title="Download as PNG">
            📥 PNG
          </button>
          <button className="download-btn" onClick={handleDownloadCSV} title="Download as CSV">
            📊 CSV
          </button>
        </div>
      </div>
      {isLoading ? (
        <div className="loader">Loading products data...</div>
      ) : data.length > 0 ? (
        <div className="top-products-list">
          {data.map((product, index) => (
            <div key={product.productId} className="product-row">
              <div className="product-rank">#{product.rank}</div>
              <div className="product-info">
                <div className="product-name">{product.productName}</div>
                <div className="product-stats">
                  {product.totalUnitsSold} units | Rs. {Number(product.totalRevenue).toLocaleString()}
                </div>
              </div>
              <div className="product-bar-container">
                <div
                  className="product-bar"
                  style={{
                    width: `${(product.totalUnitsSold / Math.max(...data.map(p => p.totalUnitsSold))) * 100}%`
                  }}
                />
              </div>
              <div className="product-value">{product.totalUnitsSold}</div>
            </div>
          ))}
        </div>
      ) : (
        <div className="no-data">No products data available</div>
      )}
    </div>
  );
}

/**
 * Cart Abandonment Funnel Chart
 */
export function CartAbandonmentChart({ data = {}, isLoading = false }) {
  const chartRef = useRef(null);
  const funnelData = data?.funnel || [];
  const summary = data?.summary || {};

  const handleDownload = async () => {
    if (chartRef.current) {
      await downloadChart(chartRef.current, 'cart-abandonment-funnel', 'png');
    }
  };

  const handleDownloadCSV = () => {
    if (funnelData.length > 0) {
      downloadChartDataAsCSV(funnelData, 'cart-abandonment-data');
    }
  };

  return (
    <div className="analytics-card" ref={chartRef}>
      <div className="analytics-header">
        <div>
          <h3>🛒 Cart Abandonment Funnel</h3>
          <p className="subtitle">Conversion funnel analysis</p>
        </div>
        <div className="chart-actions">
          <button className="download-btn" onClick={handleDownload} title="Download as PNG">
            📥 PNG
          </button>
          <button className="download-btn" onClick={handleDownloadCSV} title="Download as CSV">
            📊 CSV
          </button>
        </div>
      </div>
      {isLoading ? (
        <div className="loader">Loading abandonment data...</div>
      ) : funnelData.length > 0 ? (
        <>
          <ResponsiveContainer width="100%" height={250}>
            <FunnelChart margin={{ top: 5, right: 30, left: 0, bottom: 5 }}>
              <Tooltip formatter={(value) => value.toLocaleString()} />
              <Funnel dataKey="count" data={funnelData} fill="#8884d8">
                <LabelList dataKey="percentage" />
                {funnelData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={['#4ecdc4', '#45b7d1', '#27AE60'][index]} />
                ))}
              </Funnel>
            </FunnelChart>
          </ResponsiveContainer>
          <div className="funnel-metrics">
            <div className="metric">
              <span className="metric-label">Total Carts:</span>
              <span className="metric-value">{summary.totalCarts?.toLocaleString() || 0}</span>
            </div>
            <div className="metric">
              <span className="metric-label">Completed Orders:</span>
              <span className="metric-value">{summary.completedOrders?.toLocaleString() || 0}</span>
            </div>
            <div className="metric">
              <span className="metric-label">Abandonment Rate:</span>
              <span className="metric-value">{summary.abandonmentRate?.toFixed(1) || 0}%</span>
            </div>
            <div className="metric">
              <span className="metric-label">Conversion Rate:</span>
              <span className="metric-value">{summary.conversionRate?.toFixed(1) || 0}%</span>
            </div>
          </div>
        </>
      ) : (
        <div className="no-data">No abandonment data available</div>
      )}
    </div>
  );
}

/**
 * Order Status Distribution Chart (Donut Chart)
 */
export function OrderStatusChart({ data = {}, isLoading = false }) {
  const chartRef = useRef(null);
  const statusData = data?.data || [];
  const COLORS = statusData.map(item => item.color);

  const handleDownload = async () => {
    if (chartRef.current) {
      await downloadChart(chartRef.current, 'order-status-distribution', 'png');
    }
  };

  const handleDownloadCSV = () => {
    if (statusData.length > 0) {
      downloadChartDataAsCSV(statusData, 'order-status-data');
    }
  };

  return (
    <div className="analytics-card" ref={chartRef}>
      <div className="analytics-header">
        <div>
          <h3>📋 Order Status Distribution</h3>
          <p className="subtitle">Current order pipeline</p>
        </div>
        <div className="chart-actions">
          <button className="download-btn" onClick={handleDownload} title="Download as PNG">
            📥 PNG
          </button>
          <button className="download-btn" onClick={handleDownloadCSV} title="Download as CSV">
            📊 CSV
          </button>
        </div>
      </div>
      {isLoading ? (
        <div className="loader">Loading status data...</div>
      ) : statusData.length > 0 ? (
        <div className="status-chart-container">
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={statusData}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={({ status, percentage }) => `${status}: ${percentage}%`}
                outerRadius={80}
                fill="#8884d8"
                dataKey="count"
              >
                {statusData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index]} />
                ))}
              </Pie>
              <Tooltip formatter={(value) => `${value} orders`} />
            </PieChart>
          </ResponsiveContainer>
          <div className="status-legend">
            {statusData.map((item) => (
              <div key={item.status} className="legend-item">
                <div className="legend-color" style={{ backgroundColor: item.color }} />
                <div className="legend-info">
                  <div className="legend-label">{item.label}</div>
                  <div className="legend-value">{item.count} ({item.percentage}%)</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="no-data">No status data available</div>
      )}
    </div>
  );
}

/**
 * Main Analytics Dashboard Component
 */
export default function AdminAnalytics() {
  const [analyticsData, setAnalyticsData] = useState({
    monthlyRevenue: [],
    ordersPerMonth: [],
    topProducts: [],
    cartAbandonment: {},
    orderStatus: {}
  });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filterMonths, setFilterMonths] = useState(12);
  const [filterAbandonmentDays, setFilterAbandonmentDays] = useState(30);
  const socketRef = useRef(null);

  // Fetch analytics data
  const fetchAnalyticsData = async () => {
    setIsLoading(true);
    setError(null);
    try {
      console.log('🔄 Fetching analytics from /api/admin/analytics/all...');
      const response = await axios.get('/api/admin/analytics/all', {
        params: {
          revenueMonths: filterMonths,
          ordersMonths: filterMonths,
          productsMonths: filterMonths,
          abandonmentDays: filterAbandonmentDays,
          statusMonths: filterMonths
        }
      });

      console.log('✅ Analytics response received:', response.data);
      if (response.data?.data) {
        console.log('📊 Database Data Loaded:', {
          monthlyRevenue: response.data.data.monthlyRevenue?.length || 0,
          ordersPerMonth: response.data.data.ordersPerMonth?.length || 0,
          topProducts: response.data.data.topProducts?.length || 0,
          cartAbandonment: response.data.data.cartAbandonment ? 'present' : 'missing',
          orderStatus: response.data.data.orderStatus ? 'present' : 'missing'
        });
        setAnalyticsData(response.data.data);
      } else {
        console.warn('⚠️ No data in response');
        setError('No data in response from server');
      }
    } catch (err) {
      console.error('❌ Error fetching analytics:', {
        message: err.message,
        status: err.response?.status,
        data: err.response?.data,
        url: err.config?.url
      });
      setError(err.response?.data?.error || err.message || 'Failed to load analytics data');
    } finally {
      setIsLoading(false);
    }
  };

  // Fetch data on component mount and when filters change
  useEffect(() => {
    fetchAnalyticsData();
  }, [filterMonths, filterAbandonmentDays]);

  // Setup real-time updates via socket.io
  useEffect(() => {
    try {
      const backend = process.env.REACT_APP_API_URL || 'http://localhost:5000';
      socketRef.current = io(backend, { transports: ['websocket'], reconnectionAttempts: 3 });

      socketRef.current.on('connect', () => {
        console.log('📊 Analytics socket connected - listening for real-time updates');
      });

      // Listen for order status updates and refresh analytics
      socketRef.current.on('order_status_updated', (data) => {
        console.log('📈 Order status updated, refreshing analytics...', data);
        fetchAnalyticsData();
      });

      // Listen for new orders
      socketRef.current.on('order_created', (data) => {
        console.log('📈 New order created, refreshing analytics...', data);
        fetchAnalyticsData();
      });

      return () => {
        try {
          socketRef.current?.disconnect();
        } catch (e) {
          console.warn('Socket cleanup error:', e.message);
        }
      };
    } catch (e) {
      console.warn('⚠️ Socket initialization failed:', e.message);
    }
  }, []);

  return (
    <div className="admin-analytics">
      <div className="analytics-header-section">
        <div>
          <h2>📊 Analytics & Reports</h2>
          <p>Comprehensive business metrics and performance indicators</p>
        </div>
        <div className="analytics-filters">
          <div className="filter-group">
            <label>Time Period (Months)</label>
            <select value={filterMonths} onChange={(e) => setFilterMonths(Number(e.target.value))}>
              <option value={3}>Last 3 Months</option>
              <option value={6}>Last 6 Months</option>
              <option value={12}>Last 12 Months</option>
              <option value={24}>Last 24 Months</option>
            </select>
          </div>
          <div className="filter-group">
            <label>Cart Abandonment Period (Days)</label>
            <select value={filterAbandonmentDays} onChange={(e) => setFilterAbandonmentDays(Number(e.target.value))}>
              <option value={7}>Last 7 Days</option>
              <option value={14}>Last 14 Days</option>
              <option value={30}>Last 30 Days</option>
              <option value={90}>Last 90 Days</option>
            </select>
          </div>
          <button className="refresh-btn" onClick={fetchAnalyticsData} disabled={isLoading}>
            {isLoading ? '⏳ Loading...' : '🔄 Refresh'}
          </button>
        </div>
      </div>

      {error && <div className="error-message">{error}</div>}

      <div className="analytics-grid">
        {/* Row 1: Revenue Trend & Orders Count */}
        <div className="grid-row">
          <div className="grid-item full-width">
            <MonthlyRevenueChart data={analyticsData.monthlyRevenue} isLoading={isLoading} />
          </div>
        </div>

        <div className="grid-row">
          <div className="grid-item full-width">
            <OrdersCountChart data={analyticsData.ordersPerMonth} isLoading={isLoading} />
          </div>
        </div>

        {/* Row 2: Top Products & Cart Abandonment */}
        <div className="grid-row">
          <div className="grid-item">
            <TopProductsChart data={analyticsData.topProducts} isLoading={isLoading} />
          </div>
          <div className="grid-item">
            <CartAbandonmentChart data={analyticsData.cartAbandonment} isLoading={isLoading} />
          </div>
        </div>

        {/* Row 3: Order Status */}
        <div className="grid-row">
          <div className="grid-item full-width">
            <OrderStatusChart data={analyticsData.orderStatus} isLoading={isLoading} />
          </div>
        </div>
      </div>
    </div>
  );
}
