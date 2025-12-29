const mongoose = require('mongoose');
const Order = require('../models/mongodb/Order');
const Product = require('../models/mongodb/Product');
const User = require('../models/mongodb/User');

// Real-time dashboard statistics
async function getDashboardStats() {
  try {
    // Total Products
    const totalProducts = await Product.countDocuments({});

    // Orders This Month
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const ordersThisMonth = await Order.countDocuments({ createdAt: { $gte: startOfMonth } });

    // Monthly Revenue
    const monthlyRevenueAgg = await Order.aggregate([
      { $match: { createdAt: { $gte: startOfMonth } } },
      { $group: { _id: null, total: { $sum: '$total' } } }
    ]);
    const monthlyRevenue = monthlyRevenueAgg[0]?.total || 0;

    // Active Customers (users who placed at least one order)
    const activeCustomerIds = await Order.distinct('user', { createdAt: { $gte: startOfMonth } });
    const activeCustomers = activeCustomerIds.length;

    return {
      products: { total: totalProducts },
      revenue: { total: monthlyRevenue },
      orders: { thisMonth: ordersThisMonth },
      customers: { active: activeCustomers }
    };
  } catch (error) {
    console.error('Error getting dashboard stats:', error);
    throw error;
  }
}

// Get detailed analytics for specific metrics
async function getDetailedAnalytics(metric, timeframe = 'daily') {
  const now = new Date();
  const startDate = getTimeframeStart(now, timeframe);

  switch (metric) {
    case 'sales':
      return await getSalesAnalytics(startDate);
    case 'products':
      return await getProductAnalytics(startDate);
    case 'customers':
      return await getCustomerAnalytics(startDate);
    default:
      throw new Error('Invalid metric requested');
  }
}

// Helper function to get start date based on timeframe
function getTimeframeStart(now, timeframe) {
  switch (timeframe) {
    case 'daily':
      return new Date(now.setHours(0, 0, 0, 0));
    case 'weekly':
      return new Date(now.setDate(now.getDate() - 7));
    case 'monthly':
      return new Date(now.setMonth(now.getMonth() - 1));
    case 'yearly':
      return new Date(now.setFullYear(now.getFullYear() - 1));
    default:
      return new Date(now.setHours(0, 0, 0, 0));
  }
}

async function getSalesAnalytics(startDate) {
  return await Order.aggregate([
    {
      $match: {
        createdAt: { $gte: startDate }
      }
    },
    {
      $group: {
        _id: {
          $dateToString: { format: '%Y-%m-%d', date: '$createdAt' }
        },
        revenue: { $sum: '$total' },
        orders: { $sum: 1 }
      }
    },
    {
      $sort: { '_id': 1 }
    }
  ]);
}

async function getProductAnalytics(startDate) {
  return await Order.aggregate([
    {
      $unwind: '$items'
    },
    {
      $group: {
        _id: '$items.product',
        totalSold: { $sum: '$items.quantity' },
        revenue: { $sum: { $multiply: ['$items.price', '$items.quantity'] } }
      }
    },
    {
      $lookup: {
        from: 'products',
        localField: '_id',
        foreignField: '_id',
        as: 'product'
      }
    },
    {
      $unwind: '$product'
    },
    {
      $project: {
        name: '$product.name',
        totalSold: 1,
        revenue: 1,
        stock: '$product.stock'
      }
    }
  ]);
}

async function getCustomerAnalytics(startDate) {
  return await User.aggregate([
    {
      $match: {
        role: 'user',
        createdAt: { $gte: startDate }
      }
    },
    {
      $lookup: {
        from: 'orders',
        localField: '_id',
        foreignField: 'user',
        as: 'orders'
      }
    },
    {
      $project: {
        email: 1,
        name: 1,
        orderCount: { $size: '$orders' },
        totalSpent: { $sum: '$orders.total' }
      }
    },
    {
      $sort: { totalSpent: -1 }
    }
  ]);
}

module.exports = {
  getDashboardStats,
  getDetailedAnalytics
};
