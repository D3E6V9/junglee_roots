const Product = require('../models/mongodb/Product');
const Order = require('../models/mongodb/Order');
const { Cart } = require('../models/mongodb/Cart');

/**
 * Analytics Service - Provides comprehensive business metrics for admin dashboard
 * Implements 5 key analytics charts:
 * 1. Monthly Revenue Trend
 * 2. Orders Count per Month
 * 3. Top 5 Selling Products
 * 4. Cart Abandonment Funnel
 * 5. Order Status Distribution
 */

/**
 * 1️⃣ Monthly Revenue Trend
 * Returns revenue data grouped by month for line chart visualization
 * @param {Number} months - Number of months to retrieve (default: 12)
 * @returns {Array} Array of objects with month and revenue
 */
async function getMonthlyRevenueTrend(months = 12) {
  try {
    const endDate = new Date();
    const startDate = new Date();
    startDate.setMonth(startDate.getMonth() - (months - 1));
    startDate.setDate(1);
    startDate.setHours(0, 0, 0, 0);

    const pipeline = [
      // Filter orders within date range and only include delivered orders
      {
        $match: {
          createdAt: { $gte: startDate, $lte: endDate },
          status: 'delivered'  // Only count completed/delivered orders
        }
      },
      // Group by year and month
      {
        $group: {
          _id: {
            year: { $year: '$createdAt' },
            month: { $month: '$createdAt' }
          },
          totalRevenue: {
            $sum: { $ifNull: ['$totalAmount', '$total'] }
          },
          ordersCount: { $sum: 1 }
        }
      },
      // Sort by year and month
      { $sort: { '_id.year': 1, '_id.month': 1 } }
    ];

    const results = await Order.aggregate(pipeline);

    // Format results for frontend
    const formattedResults = results.map(item => {
      const monthDate = new Date(item._id.year, item._id.month - 1, 1);
      const monthString = monthDate.toLocaleString('default', { month: 'short', year: 'numeric' });
      return {
        month: monthString,
        revenue: parseFloat((item.totalRevenue || 0).toFixed(2)),
        ordersCount: item.ordersCount,
        yearMonth: `${item._id.year}-${String(item._id.month).padStart(2, '0')}`
      };
    });

    return formattedResults;
  } catch (error) {
    console.error('Error in getMonthlyRevenueTrend:', error);
    throw error;
  }
}

/**
 * 2️⃣ Orders Count per Month
 * Returns order count grouped by month for bar chart visualization
 * @param {Number} months - Number of months to retrieve (default: 12)
 * @returns {Array} Array of objects with month and order count
 */
async function getOrdersCountPerMonth(months = 12) {
  try {
    const endDate = new Date();
    const startDate = new Date();
    startDate.setMonth(startDate.getMonth() - (months - 1));
    startDate.setDate(1);
    startDate.setHours(0, 0, 0, 0);

    const pipeline = [
      // Filter orders within date range
      {
        $match: {
          createdAt: { $gte: startDate, $lte: endDate }
        }
      },
      // Group by year and month
      {
        $group: {
          _id: {
            year: { $year: '$createdAt' },
            month: { $month: '$createdAt' }
          },
          totalOrders: { $sum: 1 },
          cancelledOrders: {
            $sum: { $cond: [{ $eq: ['$status', 'cancelled'] }, 1, 0] }
          },
          completedOrders: {
            $sum: { $cond: [{ $eq: ['$status', 'delivered'] }, 1, 0] }
          }
        }
      },
      // Sort by year and month
      { $sort: { '_id.year': 1, '_id.month': 1 } }
    ];

    const results = await Order.aggregate(pipeline);

    // Format results for frontend
    const formattedResults = results.map(item => {
      const monthDate = new Date(item._id.year, item._id.month - 1, 1);
      const monthString = monthDate.toLocaleString('default', { month: 'short', year: 'numeric' });
      return {
        month: monthString,
        totalOrders: item.totalOrders,
        completedOrders: item.completedOrders,
        cancelledOrders: item.cancelledOrders,
        activeOrders: item.totalOrders - item.cancelledOrders,
        yearMonth: `${item._id.year}-${String(item._id.month).padStart(2, '0')}`
      };
    });

    return formattedResults;
  } catch (error) {
    console.error('Error in getOrdersCountPerMonth:', error);
    throw error;
  }
}

/**
 * 3️⃣ Top 5 Selling Products
 * Returns top 5 products by units sold for horizontal bar chart visualization
 * @param {Number} months - Number of months to analyze (default: 12)
 * @returns {Array} Array of top 5 products with sales data
 */
async function getTopSellingProducts(months = 12) {
  try {
    const endDate = new Date();
    const startDate = new Date();
    startDate.setMonth(startDate.getMonth() - (months - 1));
    startDate.setDate(1);
    startDate.setHours(0, 0, 0, 0);

    const pipeline = [
      // Filter orders within date range
      {
        $match: {
          createdAt: { $gte: startDate, $lte: endDate }
        }
      },
      // Unwind items array to access individual products
      { $unwind: '$items' },
      // Group by product
      {
        $group: {
          _id: '$items.product',
          totalQuantity: { $sum: '$items.quantity' },
          totalRevenue: {
            $sum: {
              $multiply: ['$items.quantity', '$items.price']
            }
          },
          ordersCount: { $sum: 1 }
        }
      },
      // Sort by quantity descending
      { $sort: { totalQuantity: -1 } },
      // Limit to top 5
      { $limit: 5 },
      // Lookup product details
      {
        $lookup: {
          from: 'products',
          localField: '_id',
          foreignField: '_id',
          as: 'productDetails'
        }
      },
      // Unwind product details
      { $unwind: { path: '$productDetails', preserveNullAndEmptyArrays: true } }
    ];

    const results = await Order.aggregate(pipeline);

    // Format results for frontend
    const formattedResults = results.map((item, index) => ({
      rank: index + 1,
      productId: item._id ? item._id.toString() : 'unknown',
      productName: item.productDetails?.name || 'Unknown Product',
      price: item.productDetails?.price || 0,
      totalUnitsSold: item.totalQuantity,
      totalRevenue: parseFloat((item.totalRevenue || 0).toFixed(2)),
      ordersCount: item.ordersCount,
      image: item.productDetails?.images?.[0] || null
    }));

    return formattedResults;
  } catch (error) {
    console.error('Error in getTopSellingProducts:', error);
    throw error;
  }
}

/**
 * 4️⃣ Cart Abandonment Funnel
 * Returns funnel data: total carts created, completed orders, abandonment rate
 * @param {Number} days - Number of days to analyze (default: 30)
 * @returns {Object} Funnel metrics
 */
async function getCartAbandonmentFunnel(days = 30) {
  try {
    const endDate = new Date();
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);
    startDate.setHours(0, 0, 0, 0);

    // Count total carts created within period
    const totalCarts = await Cart.countDocuments({
      createdAt: { $gte: startDate, $lte: endDate }
    });

    // Count completed orders (converted carts) from users within period
    const completedOrders = await Order.countDocuments({
      createdAt: { $gte: startDate, $lte: endDate },
      user: { $ne: null }, // Only user orders
      status: { $in: ['delivered', 'completed'] }
    });

    // Calculate abandonment rate
    const abandonmentRate = totalCarts === 0 ? 0 : ((totalCarts - completedOrders) / totalCarts) * 100;

    // Format funnel response
    return {
      // Funnel stages
      funnel: [
        {
          stage: 'Cart Created',
          count: totalCarts,
          percentage: 100
        },
        {
          stage: 'Checkout Initiated',
          count: Math.ceil(totalCarts * 0.7), // Estimated 70% proceed to checkout
          percentage: 70
        },
        {
          stage: 'Order Completed',
          count: completedOrders,
          percentage: totalCarts === 0 ? 0 : (completedOrders / totalCarts) * 100
        }
      ],
      // Summary metrics
      summary: {
        totalCarts,
        completedOrders,
        abandonedCarts: Math.max(0, totalCarts - completedOrders),
        abandonmentRate: parseFloat(Math.max(0, abandonmentRate).toFixed(2)),
        conversionRate: totalCarts === 0 ? 0 : parseFloat(((completedOrders / totalCarts) * 100).toFixed(2))
      }
    };
  } catch (error) {
    console.error('Error in getCartAbandonmentFunnel:', error);
    throw error;
  }
}

/**
 * 5️⃣ Order Status Distribution
 * Returns order count grouped by status for donut chart visualization
 * @param {Number} months - Number of months to analyze (default: 12)
 * @returns {Object} Status distribution with counts and percentages
 */
async function getOrderStatusDistribution(months = 12) {
  try {
    const endDate = new Date();
    const startDate = new Date();
    startDate.setMonth(startDate.getMonth() - (months - 1));
    startDate.setDate(1);
    startDate.setHours(0, 0, 0, 0);

    const pipeline = [
      // Filter orders within date range
      {
        $match: {
          createdAt: { $gte: startDate, $lte: endDate }
        }
      },
      // Group by status
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 }
        }
      },
      // Sort by count descending
      { $sort: { count: -1 } }
    ];

    const results = await Order.aggregate(pipeline);

    // Calculate total for percentage calculation
    const total = results.reduce((sum, item) => sum + item.count, 0);

    // Format results with colors and icons
    const statusConfig = {
      pending: { color: '#FFA500', icon: '⏱️', label: 'Pending' },
      processing: { color: '#3498DB', icon: '⚙️', label: 'Processing' },
      shipped: { color: '#9B59B6', icon: '📦', label: 'Shipped' },
      delivered: { color: '#27AE60', icon: '✅', label: 'Delivered' },
      cancelled: { color: '#E74C3C', icon: '❌', label: 'Cancelled' }
    };

    const formattedResults = results.map(item => {
      const config = statusConfig[item._id] || { color: '#95A5A6', icon: '❓', label: item._id };
      return {
        status: item._id,
        count: item.count,
        percentage: total === 0 ? 0 : parseFloat(((item.count / total) * 100).toFixed(2)),
        color: config.color,
        icon: config.icon,
        label: config.label
      };
    });

    return {
      data: formattedResults,
      total,
      summary: {
        pending: results.find(r => r._id === 'pending')?.count || 0,
        processing: results.find(r => r._id === 'processing')?.count || 0,
        shipped: results.find(r => r._id === 'shipped')?.count || 0,
        delivered: results.find(r => r._id === 'delivered')?.count || 0,
        cancelled: results.find(r => r._id === 'cancelled')?.count || 0
      }
    };
  } catch (error) {
    console.error('Error in getOrderStatusDistribution:', error);
    throw error;
  }
}

/**
 * Get all analytics data at once
 * Useful for dashboard initialization
 */
async function getAllAnalyticsData(options = {}) {
  try {
    const {
      revenueMonths = 12,
      ordersMonths = 12,
      productsMonths = 12,
      abandonmentDays = 30,
      statusMonths = 12
    } = options;

    const [
      monthlyRevenue,
      ordersPerMonth,
      topProducts,
      cartAbandonment,
      orderStatus
    ] = await Promise.all([
      getMonthlyRevenueTrend(revenueMonths),
      getOrdersCountPerMonth(ordersMonths),
      getTopSellingProducts(productsMonths),
      getCartAbandonmentFunnel(abandonmentDays),
      getOrderStatusDistribution(statusMonths)
    ]);

    return {
      monthlyRevenue,
      ordersPerMonth,
      topProducts,
      cartAbandonment,
      orderStatus,
      generatedAt: new Date().toISOString()
    };
  } catch (error) {
    console.error('Error in getAllAnalyticsData:', error);
    throw error;
  }
}

module.exports = {
  getMonthlyRevenueTrend,
  getOrdersCountPerMonth,
  getTopSellingProducts,
  getCartAbandonmentFunnel,
  getOrderStatusDistribution,
  getAllAnalyticsData
};
