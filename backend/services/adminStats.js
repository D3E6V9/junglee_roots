const Product = require('../models/mongodb/Product');
const Order = require('../models/mongodb/Order');
const User = require('../models/mongodb/User');
const ActivityLog = require('../models/mongodb/ActivityLog');

function startOfMonth(d) {
  return new Date(d.getFullYear(), d.getMonth(), 1);
}
function startOfNextMonth(d) {
  if (d.getMonth() === 11) return new Date(d.getFullYear() + 1, 0, 1);
  return new Date(d.getFullYear(), d.getMonth() + 1, 1);
}

async function computeAdminStats(now = new Date()) {
  const startThisMonth = startOfMonth(now);
  const startNext = startOfNextMonth(now);
  const prev = new Date(startThisMonth);
  prev.setMonth(prev.getMonth() - 1);
  const startPrevMonth = startOfMonth(prev);

  // Total Products
  const totalProducts = await Product.countDocuments({});
  const createdThisMonth = await Product.countDocuments({ createdAt: { $gte: startThisMonth, $lt: startNext } });
  const createdPrevMonth = await Product.countDocuments({ createdAt: { $gte: startPrevMonth, $lt: startThisMonth } });
  const totalProductsChangePercent = createdPrevMonth === 0 ? (createdThisMonth === 0 ? 0 : 100) : ((createdThisMonth - createdPrevMonth) / createdPrevMonth) * 100;

  // Orders
  const ordersThisMonth = await Order.countDocuments({ createdAt: { $gte: startThisMonth, $lt: startNext } });
  const ordersPrevMonth = await Order.countDocuments({ createdAt: { $gte: startPrevMonth, $lt: startThisMonth } });
  const ordersChangePercent = ordersPrevMonth === 0 ? (ordersThisMonth === 0 ? 0 : 100) : ((ordersThisMonth - ordersPrevMonth) / ordersPrevMonth) * 100;

  // Revenue - Only from completed (delivered) orders
  // Calculate revenue as: SUM of (quantity × price) for each item in completed orders
  const revenueAgg = await Order.aggregate([
    { 
      $match: { 
        createdAt: { $gte: startThisMonth, $lt: startNext }, 
        status: 'delivered'  // Only completed/delivered orders
      } 
    },
    {
      $unwind: '$items'
    },
    {
      $group: {
        _id: null,
        revenue: { $sum: { $multiply: ['$items.quantity', '$items.price'] } }
      }
    }
  ]);
  const monthlyRevenue = revenueAgg[0]?.revenue || 0;

  const prevRevenueAgg = await Order.aggregate([
    { 
      $match: { 
        createdAt: { $gte: startPrevMonth, $lt: startThisMonth }, 
        status: 'delivered'  // Only completed/delivered orders
      } 
    },
    {
      $unwind: '$items'
    },
    {
      $group: {
        _id: null,
        revenue: { $sum: { $multiply: ['$items.quantity', '$items.price'] } }
      }
    }
  ]);
  const revenuePrevMonth = prevRevenueAgg[0]?.revenue || 0;
  const revenueChangePercent = revenuePrevMonth === 0 ? (monthlyRevenue === 0 ? 0 : 100) : ((monthlyRevenue - revenuePrevMonth) / revenuePrevMonth) * 100;

  // Active Customers
  const THIRTY_DAYS = 30 * 24 * 60 * 60 * 1000;
  const activeSince = new Date(Date.now() - THIRTY_DAYS);
  const activeCustomers = await User.countDocuments({ lastLogin: { $gte: activeSince } });
  const totalUsers = await User.countDocuments({});
  const activeCustomersPercent = totalUsers === 0 ? 0 : (activeCustomers / totalUsers) * 100;

  // Performance Metrics
  // Traffic % = sessions/pageviews/product views relative to baseline (NOW ACTIVELY LOGGED)
  const thisMonthUserActions = await ActivityLog.countDocuments({
    createdAt: { $gte: startThisMonth, $lt: startNext },
    action: { $in: ['user_visit', 'page_view', 'product_view'] }
  });
  const prevMonthUserActions = await ActivityLog.countDocuments({
    createdAt: { $gte: startPrevMonth, $lt: startThisMonth },
    action: { $in: ['user_visit', 'page_view', 'product_view'] }
  });
  const trafficPercent = prevMonthUserActions === 0 ? (thisMonthUserActions === 0 ? 0 : 100) : (thisMonthUserActions / prevMonthUserActions) * 100;

  // Engagement % = user interactions (logins, orders, registrations) relative to baseline
  const engagementActions = await ActivityLog.countDocuments({
    createdAt: { $gte: startThisMonth, $lt: startNext },
    action: { $in: ['user_login', 'created_order', 'created_order_buynow', 'user_registered'] }
  });
  const prevEngagementActions = await ActivityLog.countDocuments({
    createdAt: { $gte: startPrevMonth, $lt: startThisMonth },
    action: { $in: ['user_login', 'created_order', 'created_order_buynow', 'user_registered'] }
  });
  const engagementPercent = prevEngagementActions === 0 ? (engagementActions === 0 ? 0 : 100) : (engagementActions / prevEngagementActions) * 100;

  // Conversion % = orders / unique visitors
  const uniqueVisitors = await ActivityLog.countDocuments({
    createdAt: { $gte: startThisMonth, $lt: startNext },
    action: 'user_visit'
  });
  const conversionPercent = uniqueVisitors === 0 ? 0 : Math.min(100, (ordersThisMonth / Math.max(1, uniqueVisitors)) * 100);

  // Recent Activity
  const recentActivity = await ActivityLog.find({}).sort({ createdAt: -1 }).limit(100).lean();

  return {
    // Basic stats
    totalProducts,
    createdThisMonth,
    createdPrevMonth,
    totalProductsChangePercent,
    ordersThisMonth,
    ordersPrevMonth,
    ordersChangePercent,
    monthlyRevenue,
    revenuePrevMonth,
    revenueChangePercent,
    activeCustomers,
    activeCustomersPercent,
    // Performance metrics
    performance: {
      traffic: Math.round(Math.max(0, Math.min(100, trafficPercent))),
      engagement: Math.round(Math.max(0, Math.min(100, engagementPercent))),
      conversion: Math.round(Math.max(0, Math.min(100, conversionPercent)))
    },
    // Activity
    recentActivity
  };
}

module.exports = { computeAdminStats };
