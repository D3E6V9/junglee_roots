const express = require('express');
const router = express.Router();
const adminAuth = require('../middleware/adminAuth');
const socketIO = require('../config/socket');
const { computeAdminStats } = require('../services/adminStats');
const {
  getMonthlyRevenueTrend,
  getOrdersCountPerMonth,
  getTopSellingProducts,
  getCartAbandonmentFunnel,
  getOrderStatusDistribution,
  getAllAnalyticsData
} = require('../services/analyticsService');
const User = require('../models/mongodb/User');
const Order = require('../models/mongodb/Order');
const ActivityLog = require('../models/mongodb/ActivityLog');

function startOfMonth(d) {
  return new Date(d.getFullYear(), d.getMonth(), 1);
}
function startOfNextMonth(d) {
  if (d.getMonth() === 11) return new Date(d.getFullYear() + 1, 0, 1);
  return new Date(d.getFullYear(), d.getMonth() + 1, 1);
}

// GET /api/admin/stats
router.get('/stats', adminAuth, async (req, res) => {
  try {
    console.log('📊 Fetching admin stats...');
    const stats = await computeAdminStats();
    console.log('📊 Admin stats computed:', {
      totalProducts: stats.totalProducts,
      ordersThisMonth: stats.ordersThisMonth,
      monthlyRevenue: stats.monthlyRevenue,
      activeCustomers: stats.activeCustomers
    });
    res.json(stats);
  } catch (err) {
    console.error('Error in /api/admin/stats', err);
    res.status(500).json({ error: 'Failed to compute admin stats' });
  }
});

// GET /api/admin/orders?filter=logged_in|guest&page=1&limit=25&q=&sort=createdAt:desc
router.get('/orders', adminAuth, async (req, res) => {
  try {
    const { filter, page = 1, limit = 25, q, sort = 'createdAt:desc' } = req.query;
    const pageNum = Math.max(1, parseInt(page, 10));
    const lim = Math.min(200, parseInt(limit, 10) || 25);
    const [sortField, sortDir] = sort.split(':');
    const sortObj = { [sortField || 'createdAt']: sortDir === 'asc' ? 1 : -1 };

    const query = {};
    if (filter === 'logged_in') query.user = { $ne: null };
    else if (filter === 'guest') query.$or = [{ user: null }, { sessionId: { $exists: true, $ne: null } }];

    if (q) {
      const re = new RegExp(q, 'i');
      query.$or = query.$or || [];
      query.$or.push({ sessionId: re }, { _id: re }, { 'items.product': re });
      // For user email search we will populate then filter client-side if necessary
    }

    const total = await Order.countDocuments(query);
    const orders = await Order.find(query)
      .populate('user', 'name email phone address')
      .populate('items.product', 'name price images plantSize')
      .sort(sortObj)
      .skip((pageNum - 1) * lim)
      .limit(lim);

    const formattedOrders = orders.map(order => {
      // Build user object: prefer explicit userDetails snapshot, then populated user, else Guest
      const userObj = order.userDetails ? {
        name: order.userDetails.name,
        email: order.userDetails.email,
        phone: order.userDetails.phone,
        address: order.userDetails.address
      } : (order.user ? {
        name: order.user.name,
        email: order.user.email,
        phone: order.user.phone,
        address: order.user.address
      } : { name: 'Guest' });

      const mappedItems = order.items.map(item => {
        const productPop = item.product || {};
        const snapshot = item.productDetails || {};
        const name = snapshot.name || productPop.name || 'N/A';
        const size = snapshot.size || item.selectedSize || '-';
        const planterType = snapshot.planterType || item.selectedPlanter || '-';
        const color = snapshot.color || item.selectedPlanterColor || '-';
        const plantSize = snapshot.plantSize || productPop.plantSize || null;
        const quantity = item.quantity || 0;
        const price = (typeof item.price === 'number') ? item.price : (productPop.price || 0);

        return {
          name,
          size,
          planterType,
          color,
          quantity,
          price,
          productId: productPop._id || null,
          productDetails: {
            ...snapshot,
            plantSize
          },
          images: productPop.images || []
        };
      });

      return {
        orderId: order._id ? order._id.toString() : null,
        orderReference: order.orderReference || null,
        user: userObj,
        items: mappedItems,
        shippingAddress: order.shippingAddress,
        subtotal: order.subtotal || order.total || 0,
        total: order.total || order.totalAmount || 0,
        status: order.status,
        paymentStatus: order.paymentStatus,
        createdAt: order.createdAt
      };
    });

    res.json({ data: formattedOrders, meta: { page: pageNum, limit: lim, total } });
  } catch (err) {
    console.error('Error in /api/admin/orders', err);
    res.status(500).json({ error: 'Failed to fetch orders' });
  }
});

// GET /api/admin/customers?filter=logged_in|guest&page=1&limit=25&q=
router.get('/customers', adminAuth, async (req, res) => {
  try {
    const { filter, page = 1, limit = 25, q, sort = 'createdAt:desc' } = req.query;
    const pageNum = Math.max(1, parseInt(page, 10));
    const lim = Math.min(200, parseInt(limit, 10) || 25);

    if (filter === 'guest') {
      // Aggregate guest sessions from orders
      const match = { user: null };
      if (q) match.sessionId = new RegExp(q, 'i');

      const sessions = await Order.aggregate([
        { $match: match },
        { $group: { _id: '$sessionId', visitedDates: { $push: '$createdAt' }, lastVisit: { $max: '$createdAt' }, sampleOrder: { $first: '$$ROOT' } } },
        { $sort: { lastVisit: -1 } },
        { $skip: (pageNum - 1) * lim },
        { $limit: lim }
      ]);
      const totalSessions = await Order.distinct('sessionId', { user: null }).then(a => a.length);
      
      // Transform guest sessions to match user format
      const guestData = sessions.map(s => ({
        id: s._id,
        email: 'Guest',
        name: `Guest (${s._id.slice(-6)})`,
        lastLogin: s.lastVisit,
        createdAt: s.visitedDates[0],
        totalOrders: s.visitedDates.length,
        lastOrder: s.lastVisit,
        isGuest: true
      }));
      
      res.json({ data: guestData, meta: { page: pageNum, limit: lim, total: totalSessions } });
      return;
    }

    // logged_in users
    const userQuery = {};
    if (q) userQuery.$or = [{ email: new RegExp(q, 'i') }, { name: new RegExp(q, 'i') }];

    const totalUsers = await User.countDocuments(userQuery);
    const users = await User.find(userQuery)
      .sort({ createdAt: -1 })
      .skip((pageNum - 1) * lim)
      .limit(lim)
      .lean();

    // Attach total orders per user (simple approach)
    const userIds = users.map(u => u._id);
    const ordersCounts = await Order.aggregate([
      { $match: { user: { $in: userIds } } },
      { $group: { _id: '$user', totalOrders: { $sum: 1 }, lastOrder: { $max: '$createdAt' } } }
    ]);
    const countsMap = {};
    ordersCounts.forEach(c => { countsMap[c._id.toString()] = c; });

    const enriched = users.map(u => ({
      id: u._id,
      email: u.email,
      name: u.name,
      lastLogin: u.lastLogin,
      active: u.active,
      totalOrders: countsMap[u._id.toString()]?.totalOrders || 0,
      lastOrder: countsMap[u._id.toString()]?.lastOrder || null
    }));

    res.json({ data: enriched, meta: { page: pageNum, limit: lim, total: totalUsers } });
  } catch (err) {
    console.error('Error in /api/admin/customers', err);
    res.status(500).json({ error: 'Failed to fetch customers' });
  }
});

// PUT /api/admin/orders/:orderId/status - Update order status
router.put('/orders/:orderId/status', adminAuth, async (req, res) => {
  try {
    const { orderId } = req.params;
    const { status } = req.body;
    
    console.log('📝 [ADMIN ORDER UPDATE] Received request:', { orderId, status });
    
    // Validate status value
    const validStatuses = ['pending', 'processing', 'shipped', 'delivered', 'cancelled'];
    if (!validStatuses.includes(status)) {
      console.error('❌ Invalid status:', status);
      return res.status(400).json({ 
        error: 'Invalid status. Must be one of: ' + validStatuses.join(', ') 
      });
    }
    
    // Check if orderId is valid
    if (!require('mongoose').Types.ObjectId.isValid(orderId)) {
      console.error('❌ Invalid order ID format:', orderId);
      return res.status(400).json({ error: 'Invalid order ID format' });
    }
    
    console.log('🔄 [ADMIN ORDER UPDATE] Updating order in database...');
    
    // Update the order
    const order = await Order.findByIdAndUpdate(
      orderId,
      { status },
      { new: true }
    ).populate('user', 'name email phone address');
    
    if (!order) {
      console.error('❌ Order not found:', orderId);
      return res.status(404).json({ error: 'Order not found' });
    }
    
    console.log('✅ [ADMIN ORDER UPDATE] Order updated successfully:', { 
      orderId: order._id, 
      status: order.status,
      user: order.user?._id 
    });
    
    // Log the activity
    await require('../services/activityLogger').logActivity(
      'admin',
      req.user?._id || null,
      'updated_order_status',
      { orderId, newStatus: status }
    );
    
    // Get socket.io instance and emit real-time update
    const io = socketIO.getIO();
    if (io) {
      // Emit to all connected admin clients
      io.emit('order_status_updated', {
        orderId: order._id.toString(),
        status: order.status,
        timestamp: new Date()
      });
      
      // If order has a user, emit to that specific user (via socket)
      if (order.user) {
        console.log('📢 Emitting user update event:', `user_order_update_${order.user._id}`);
        io.emit(`user_order_update_${order.user._id}`, {
          orderId: order._id.toString(),
          status: order.status,
          message: `Your order status has been updated to ${status.toUpperCase()}`,
          timestamp: new Date()
        });
      }
    } else {
      console.warn('⚠️ Socket.io not initialized');
    }
    
    res.json({
      message: 'Order status updated successfully',
      order: {
        orderId: order._id,
        status: order.status,
        user: order.user,
        updatedAt: order.updatedAt
      }
    });
  } catch (err) {
    console.error('❌ [ADMIN ORDER UPDATE] Error updating order status:', {
      message: err.message,
      stack: err.stack,
      orderId: req.params.orderId,
      status: req.body.status
    });
    res.status(500).json({ error: 'Failed to update order status', details: err.message });
  }
});

// Activity logs endpoint
router.get('/activity', adminAuth, async (req, res) => {
  try {
    const { page = 1, limit = 100 } = req.query;
    const pageNum = Math.max(1, parseInt(page, 10));
    const lim = Math.min(500, parseInt(limit, 10));
    const total = await ActivityLog.countDocuments({});
    const items = await ActivityLog.find({}).sort({ createdAt: -1 }).skip((pageNum - 1) * lim).limit(lim).lean();
    res.json({ data: items, meta: { page: pageNum, limit: lim, total } });
  } catch (err) {
    console.error('Error in /api/admin/activity', err);
    res.status(500).json({ error: 'Failed to fetch activity logs' });
  }
});

// POST /api/admin/upload - Upload image to Cloudinary
router.post('/upload', adminAuth, async (req, res) => {
  try {
    const multer = require('multer');
    const imageService = require('../services/imageService');
    
    const upload = multer({ storage: multer.memoryStorage() }).single('file');
    
    upload(req, res, async (err) => {
      if (err) {
        return res.status(400).json({ message: 'File upload error', error: err.message });
      }
      
      if (!req.file) {
        return res.status(400).json({ message: 'No file provided' });
      }
      
      try {
        const result = await imageService.uploadImageToCloudinary(req.file.buffer, `service_${Date.now()}`);
        res.json({
          secure_url: result.url,
          public_id: result.publicId,
          url: result.url
        });
      } catch (uploadErr) {
        console.error('Cloudinary upload error:', uploadErr);
        res.status(500).json({ message: 'Image upload failed', error: uploadErr.message });
      }
    });
  } catch (err) {
    console.error('Error in /api/admin/upload', err);
    res.status(500).json({ message: 'Upload error', error: err.message });
  }
});

// ==================== ANALYTICS ENDPOINTS ====================

/**
 * GET /api/admin/analytics/revenue-trend
 * Monthly Revenue Trend (Line Chart)
 * Query params: months=12
 */
router.get('/analytics/revenue-trend', adminAuth, async (req, res) => {
  try {
    const months = Math.min(Math.max(parseInt(req.query.months) || 12, 1), 24);
    const data = await getMonthlyRevenueTrend(months);
    res.json({ data, chartType: 'line' });
  } catch (err) {
    console.error('Error fetching revenue trend:', err);
    res.status(500).json({ error: 'Failed to fetch revenue trend data' });
  }
});

/**
 * GET /api/admin/analytics/orders-count
 * Orders Count per Month (Bar Chart)
 * Query params: months=12
 */
router.get('/analytics/orders-count', adminAuth, async (req, res) => {
  try {
    const months = Math.min(Math.max(parseInt(req.query.months) || 12, 1), 24);
    const data = await getOrdersCountPerMonth(months);
    res.json({ data, chartType: 'bar' });
  } catch (err) {
    console.error('Error fetching orders count:', err);
    res.status(500).json({ error: 'Failed to fetch orders count data' });
  }
});

/**
 * GET /api/admin/analytics/top-products
 * Top 5 Selling Products (Horizontal Bar Chart)
 * Query params: months=12
 */
router.get('/analytics/top-products', adminAuth, async (req, res) => {
  try {
    const months = Math.min(Math.max(parseInt(req.query.months) || 12, 1), 24);
    const data = await getTopSellingProducts(months);
    res.json({ data, chartType: 'horizontalBar' });
  } catch (err) {
    console.error('Error fetching top products:', err);
    res.status(500).json({ error: 'Failed to fetch top products data' });
  }
});

/**
 * GET /api/admin/analytics/cart-abandonment
 * Cart Abandonment Funnel Analysis
 * Query params: days=30
 */
router.get('/analytics/cart-abandonment', adminAuth, async (req, res) => {
  try {
    const days = Math.min(Math.max(parseInt(req.query.days) || 30, 1), 365);
    const data = await getCartAbandonmentFunnel(days);
    res.json({ data, chartType: 'funnel' });
  } catch (err) {
    console.error('Error fetching cart abandonment:', err);
    res.status(500).json({ error: 'Failed to fetch cart abandonment data' });
  }
});

/**
 * GET /api/admin/analytics/order-status
 * Order Status Distribution (Donut Chart)
 * Query params: months=12
 */
router.get('/analytics/order-status', adminAuth, async (req, res) => {
  try {
    const months = Math.min(Math.max(parseInt(req.query.months) || 12, 1), 24);
    const data = await getOrderStatusDistribution(months);
    res.json({ data, chartType: 'donut' });
  } catch (err) {
    console.error('Error fetching order status:', err);
    res.status(500).json({ error: 'Failed to fetch order status data' });
  }
});

/**
 * GET /api/admin/analytics/all
 * Get all analytics data at once
 * Query params: revenueMonths=12, ordersMonths=12, productsMonths=12, abandonmentDays=30, statusMonths=12
 */
router.get('/analytics/all', adminAuth, async (req, res) => {
  try {
    const options = {
      revenueMonths: Math.min(Math.max(parseInt(req.query.revenueMonths) || 12, 1), 24),
      ordersMonths: Math.min(Math.max(parseInt(req.query.ordersMonths) || 12, 1), 24),
      productsMonths: Math.min(Math.max(parseInt(req.query.productsMonths) || 12, 1), 24),
      abandonmentDays: Math.min(Math.max(parseInt(req.query.abandonmentDays) || 30, 1), 365),
      statusMonths: Math.min(Math.max(parseInt(req.query.statusMonths) || 12, 1), 24)
    };
    const data = await getAllAnalyticsData(options);
    res.json({ data, success: true });
  } catch (err) {
    console.error('Error fetching all analytics:', err);
    res.status(500).json({ error: 'Failed to fetch analytics data' });
  }
});

module.exports = router;
