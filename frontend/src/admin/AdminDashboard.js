import React, { useState, useEffect, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import './AdminDashboard.css';
import Analytics from '../analytics/ZenBonsaiAnalytics';
import ProductsTab from './ProductsTab';
import ContentManagement from './ContentManagement';
import AdminServices from './AdminServices';
import AboutUsManagement from './AboutUsManagement';
import SocialLinksManagement from './SocialLinksManagement';
import ChatbotInfoManagement from './ChatbotInfoManagement';
import { AdminAuthContext } from '../context/AdminAuthContext';
import DashboardCard from './components/DashboardCard';
import RecentActivity from './components/RecentActivity';
import PerformanceMetrics from './components/PerformanceMetrics';
import AdminAnalytics from './components/AdminAnalytics';
import axios from '../utils/axiosConfig';
import AdminCustomers from './components/AdminCustomers';
import OrderManagement from './components/OrderManagement';
import AdminAvatarDropdown from './components/AdminAvatarDropdown';
import ChangePassword from './components/ChangePassword';
import SiteSettingsManagement from './SiteSettingsManagement';
import AdminManagement from './components/AdminManagement';

const TABS = [
  { id: 'dashboard', label: 'Dashboard', icon: '📊' },
  { id: 'content', label: 'Content Management', icon: '🎬' },
  { id: 'aboutus', label: 'About Us', icon: 'ℹ️' },
  { id: 'services', label: 'Services', icon: '✨' },
  { id: 'products', label: 'Products', icon: '🌿' },
  { id: 'orders', label: 'Orders', icon: '📦' },
  { id: 'customers', label: 'Customers', icon: '👥' },
  { id: 'social', label: 'Social Links', icon: '🔗' },
  { id: 'chatbot', label: 'Chatbot Info', icon: '🤖' },
  { id: 'admin', label: 'Admin Management', icon: '🔐' },
  { id: 'inventory', label: 'Inventory', icon: '📋' },
  { id: 'analytics', label: 'Analytics', icon: '📈' },
  { id: 'settings', label: 'Settings', icon: '⚙️' }
];

const DASHBOARD_CARDS = [
  {
    id: 'products',
    label: 'Total Products',
    icon: '🌿',
    iconBackground: '#4ecdc4',
    getValue: (stats) => stats?.totalProducts ?? '-',
    getChange: (stats) => typeof stats?.totalProductsChangePercent === 'number' ? stats.totalProductsChangePercent : null
  },
  {
    id: 'orders',
    label: 'Orders This Month',
    icon: '📦',
    iconBackground: '#45b7d1',
    getValue: (stats) => stats?.ordersThisMonth ?? '-',
    getChange: (stats) => typeof stats?.ordersChangePercent === 'number' ? stats.ordersChangePercent : null
  },
  {
    id: 'revenue',
    label: 'Monthly Revenue',
    icon: '💰',
    iconBackground: '#96ceb4',
    getValue: (stats) => (typeof stats?.monthlyRevenue === 'number' && stats.monthlyRevenue !== 0) ? `Rs. ${Number(stats.monthlyRevenue).toLocaleString()}` : '-',
    getChange: (stats) => typeof stats?.revenueChangePercent === 'number' ? stats.revenueChangePercent : null
  },
  {
    id: 'customers',
    label: 'Active Customers',
    icon: '👥',
    iconBackground: '#2c5530',
    getValue: (stats) => stats?.activeCustomers ?? '-',
    getChange: (stats) => typeof stats?.activeCustomersPercent === 'number' ? stats.activeCustomersPercent : null
  }
];

export default function AdminDashboard() {
  const navigate = useNavigate();
  const { adminUser, adminLogout, loading: authLoading } = useContext(AdminAuthContext);

  // Initialize activeTab from localStorage, default to 'dashboard'
  const [activeTab, setActiveTab] = useState(() => {
    const savedTab = localStorage.getItem('adminActiveTab');
    return savedTab || 'dashboard';
  });
  const [showAllActivities, setShowAllActivities] = useState(false);

  // Dashboard stats
  const [stats, setStats] = useState(null);
  const [loadingStats, setLoadingStats] = useState(false);
  const [statsError, setStatsError] = useState(null);

  // Orders
  const [orders, setOrders] = useState([]);
  const [ordersMeta, setOrdersMeta] = useState(null);
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [ordersError, setOrdersError] = useState(null);

  // Persist activeTab to localStorage whenever it changes
  useEffect(() => {
    localStorage.setItem('adminActiveTab', activeTab);
  }, [activeTab]);

  // Only redirect to login after auth loading is complete
  useEffect(() => {
    if (!authLoading && !adminUser && !localStorage.getItem('adminToken')) {
      navigate('/admin/login');
    }
  }, [authLoading, adminUser, navigate]);

  useEffect(() => {
    if (activeTab !== 'dashboard') return;

    const fetchStats = async () => {
      setLoadingStats(true);
      setStatsError(null);
      try {
        console.log('📊 Fetching admin stats from /api/admin/stats');
        const resp = await axios.get('/api/admin/stats');
        const data = resp.data || resp;
        console.log('📊 Dashboard stats loaded successfully:', data);
        console.log('📊 Stats details:', {
          totalProducts: data?.totalProducts,
          ordersThisMonth: data?.ordersThisMonth,
          monthlyRevenue: data?.monthlyRevenue,
          activeCustomers: data?.activeCustomers
        });
        setStats(data);
      } catch (err) {
        console.error('❌ Failed to fetch admin stats:', err);
        console.error('❌ Error details:', {
          status: err.response?.status,
          message: err.message,
          data: err.response?.data
        });
        setStatsError('Failed to load dashboard statistics');
      } finally {
        setLoadingStats(false);
      }
    };

    fetchStats();
  }, [activeTab]);

  useEffect(() => {
    if (activeTab !== 'orders') return;

    const fetchOrders = async () => {
      setLoadingOrders(true);
      setOrdersError(null);
      try {
        const resp = await axios.get('/api/admin/orders');
        const payload = resp.data || resp;
        const arr = payload.data || payload;
        setOrders(Array.isArray(arr) ? arr : []);
        setOrdersMeta(payload.meta || null);
      } catch (err) {
        console.error('Failed to fetch orders', err);
        setOrdersError('Failed to load orders');
      } finally {
        setLoadingOrders(false);
      }
    };

    fetchOrders();
  }, [activeTab]);

  const handleTabSwitch = (tabId) => {
    setActiveTab(tabId);
    try { Analytics.track && Analytics.track('admin_tab_switch', { tab: tabId }); } catch(e){}
  };

  // Filter activities from last 24 hours
  const getActivitiesLast24Hours = () => {
    if (!stats?.recentActivity) return [];
    const now = new Date();
    const twentyFourHoursAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    return stats.recentActivity.filter(activity => {
      const activityDate = new Date(activity.createdAt);
      return activityDate >= twentyFourHoursAgo;
    });
  };

  const activitiesToDisplay = showAllActivities 
    ? getActivitiesLast24Hours() 
    : (stats?.recentActivity || []).slice(0, 5);

  return (
    <div className="admin-container">
      <div className="sidebar">
        <div className="sidebar-header">
          <h2>Junglee</h2>
          <p>Admin Dashboard</p>
        </div>
        <nav className="sidebar-nav" role="navigation">
          <ul style={{ listStyle: 'none', padding: 0, margin: 0 }} role="tablist">
            {TABS.map(tab => (
              <li className="nav-item" key={tab.id} role="presentation">
                <a
                  href="#"
                  className={`nav-link${activeTab === tab.id ? ' active' : ''}`}
                  onClick={e => { e.preventDefault(); handleTabSwitch(tab.id); }}
                  data-tab={tab.id}
                  role="tab"
                  aria-selected={activeTab === tab.id}
                  aria-controls={tab.id}
                >
                  <span className="nav-icon" aria-hidden="true">{tab.icon}</span>
                  {tab.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </div>

      <div className="main-content">
        <div className="main-header">
          <div>
            <h1 className="main-title">Dashboard</h1>
            <p className="main-subtitle">Welcome back, Admin. Here's what's happening with your bonsai business today.</p>
          </div>
          <AdminAvatarDropdown adminUser={adminUser} />
        </div>

        {activeTab === 'dashboard' && (
          <div className="tab-content active" id="dashboard" role="tabpanel">
            <div className="stats-grid">
              {DASHBOARD_CARDS.map(card => (
                <DashboardCard
                  key={card.id}
                  icon={card.icon}
                  iconBackground={card.iconBackground}
                  label={card.label}
                  value={card.getValue(stats)}
                  change={card.getChange(stats)}
                  loading={loadingStats}
                />
              ))}
            </div>

            <PerformanceMetrics 
              performance={stats?.performance}
              loading={loadingStats}
            />

            <div className="content-section">
              <div className="section-header">
                <h2 className="section-title">Recent Activity</h2>
                <button 
                  onClick={() => setShowAllActivities(!showAllActivities)}
                  className="btn btn-outline btn-sm"
                >
                  {showAllActivities ? 'Show Less' : 'View All'}
                </button>
              </div>
              <div style={{ padding: '0' }}>
                <RecentActivity
                  activities={activitiesToDisplay}
                  loading={loadingStats}
                  limit={showAllActivities ? 100 : 5}
                />
              </div>
            </div>
          </div>
        )}

        {activeTab === 'content' && (
          <div className="tab-content active" id="content">
            <ContentManagement />
          </div>
        )}

        {activeTab === 'services' && (
          <div className="tab-content active" id="services">
            <AdminServices />
          </div>
        )}

        {activeTab === 'aboutus' && (
          <div className="tab-content active" id="aboutus">
            <AboutUsManagement />
          </div>
        )}

        {activeTab === 'products' && (
          <div className="tab-content active" id="products">
            <ProductsTab />
          </div>
        )}

        {activeTab === 'orders' && (
          <div className="tab-content active" id="orders">
            <OrderManagement orders={orders} loading={loadingOrders} error={ordersError} />
          </div>
        )}

        {activeTab === 'customers' && (
          <div className="tab-content active" id="customers">
            <div className="content-section">
              <div className="section-header">
                <h2 className="section-title">Customer Management</h2>
              </div>
              <div style={{ padding: '2rem' }}>
                <AdminCustomers />
              </div>
            </div>
          </div>
        )}

        {activeTab === 'social' && (
          <div className="tab-content active" id="social">
            <div className="content-section">
              <SocialLinksManagement />
            </div>
          </div>
        )}

        {activeTab === 'chatbot' && (
          <div className="tab-content active" id="chatbot">
            <div className="content-section">
              <ChatbotInfoManagement />
            </div>
          </div>
        )}

        {activeTab === 'inventory' && (
          <div className="tab-content active" id="inventory">
            <div className="content-section">
              <div className="section-header">
                <h2 className="section-title">Inventory Management</h2>
              </div>
              <div style={{ padding: '2rem', textAlign: 'center', color: '#666' }}>
                <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>📋</div>
                <p>Inventory management interface would be implemented here</p>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'analytics' && (
          <div className="tab-content active" id="analytics">
            <AdminAnalytics />
          </div>
        )}

        {activeTab === 'admin' && (
          <div className="tab-content active" id="admin">
            <AdminManagement />
          </div>
        )}

        {activeTab === 'settings' && (
          <div className="tab-content active" id="settings">
            <ChangePassword />
            <div style={{ marginTop: '1.5rem' }}>
              <SiteSettingsManagement />
            </div>
          </div>
        )}

      </div>
    </div>
  );
}

