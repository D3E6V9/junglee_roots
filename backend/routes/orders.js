const express = require('express');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const Order = require('../models/mongodb/Order');
const { Cart } = require('../models/mongodb/Cart');
const Product = require('../models/mongodb/Product');
const router = express.Router();
const { logActivity } = require('../services/activityLogger');

// Use the standard auth middleware from middleware/auth.js
const auth = require('../middleware/auth');

const OrderItem = require('../models/mongodb/OrderItem');
const User = require('../models/mongodb/User');
const socketConfig = require('../config/socket');

router.post('/', auth, async (req, res) => {
  try {
    console.log('=== ORDER CREATION STARTED ===');
    console.log('Timestamp:', new Date().toISOString());
    console.log('User ID:', req.user._id);
    
    // SECURITY: Get user details from authenticated request
    // req.user is set by auth middleware in middleware/auth.js
    const user = await User.findById(req.user._id);
    if (!user) {
      console.error('❌ User not found');
      return res.status(404).json({ message: 'User not found' });
    }

    console.log('✓ User found:', user.email);

    const cart = await Cart.findOne({ user: req.user._id }).populate('items.product');
    if (!cart || !cart.items || cart.items.length === 0) {
      console.error('❌ Cart is empty');
      return res.status(400).json({ message: 'Cart is empty' });
    }

    console.log(`✓ Cart found with ${cart.items.length} items`);

    // Destructure contact and shipping data from request body
    const { contact = {}, shipping = {} } = req.body;

    console.log('📋 Order request received');
    console.log('  contact:', contact);
    console.log('  shipping:', shipping);

    // Prepare userDetails - use from request body first, fall back to user profile
    const userDetails = {
      name: (contact.name && contact.name.trim()) || user.name || '',
      email: (contact.email && contact.email.trim()) || user.email || '',
      phone: (contact.phone && contact.phone.trim()) || user.phone || '',
      address: (shipping.address && shipping.address.trim()) || user.address || ''
    };

    console.log('  Prepared userDetails:', userDetails);

    // Validate that all required fields are present
    if (!userDetails.name || !userDetails.name.trim()) {
      console.error('❌ Validation failed: Name is required');
      return res.status(400).json({ message: 'Name is required' });
    }
    if (!userDetails.email || !userDetails.email.trim()) {
      console.error('❌ Validation failed: Email is required');
      return res.status(400).json({ message: 'Email is required' });
    }
    if (!userDetails.phone || !userDetails.phone.trim()) {
      console.error('❌ Validation failed: Phone is required');
      return res.status(400).json({ message: 'Phone is required' });
    }
    if (!userDetails.address || !userDetails.address.trim()) {
      console.error('❌ Validation failed: Address is required');
      return res.status(400).json({ message: 'Address is required' });
    }

    console.log('✓ All validations passed');

    let total = 0;
    const items = [];
    for (const item of cart.items) {
      if (!item.product) {
        console.warn('⚠️ Skipping item with missing product');
        continue; // Skip invalid items
      }
      const price = item.product.price || 0;
      total += price * item.quantity;
      
      items.push({
        product: item.product._id,
        quantity: item.quantity,
        price,
        selectedSize: item.selectedSize,
        selectedPlanter: item.selectedPlanter,
        selectedPlanterColor: item.selectedPlanterColor,
        productDetails: {
          name: item.product.name,
          size: item.selectedSize,
          planterType: item.selectedPlanter || '-',
          color: item.selectedPlanterColor || '-',
          plantSize: item.product.plantSize || null
        }
      });
    }

    console.log(`  Processed ${items.length} items, total: ${total}`);

    if (items.length === 0) {
      console.error('❌ No valid items found in cart');
      return res.status(400).json({ message: 'No valid items in cart' });
    }

    // Prepare shipping address
    const shippingAddress = {
      street: shipping.address || shipping.street || userDetails.address || '',
      city: shipping.city || '',
      state: shipping.state || '',
      zipCode: shipping.zipCode || shipping.zip || '',
      country: shipping.country || 'Nepal'
    };

    console.log('Creating order with:');
    console.log('  userDetails:', userDetails);
    console.log('  items count:', items.length);
    console.log('  total:', total);
    console.log('  shippingAddress:', shippingAddress);

    const order = new Order({
      user: req.user._id,
      items,
      subtotal: total,
      totalAmount: total,
      total,
      status: 'pending',
      paymentStatus: 'pending',
      userDetails,
      shippingAddress
    });

    console.log('Order object created, attempting to save...');

    try {
      const savedOrder = await order.save();
      console.log('✓ Order saved successfully:', savedOrder._id);

      // Empty the user's cart
      cart.items = [];
      await cart.save();
      console.log('✓ Cart emptied');

      // Emit socket event for admin
      const io = socketConfig.getIO();
      if (io) {
        io.emit('newOrder', {
          orderId: savedOrder._id,
          userDetails: savedOrder.userDetails,
          items: savedOrder.items,
          total: savedOrder.total,
          status: savedOrder.status,
          createdAt: savedOrder.createdAt
        });
      }

      // Log activity
      await logActivity('user', req.user._id, 'created_order', { orderId: savedOrder._id.toString(), total });

      console.log('✓ Returning success response for order:', savedOrder._id);
      // Return success with order details
      return res.status(201).json({
        _id: savedOrder._id,
        status: savedOrder.status,
        total: savedOrder.total,
        items: savedOrder.items
      });
    } catch (error) {
      console.error('❌ Error saving order:', error);
      console.error('Error details:', {
        message: error.message,
        code: error.code,
        name: error.name,
        stack: error.stack
      });
      return res.status(500).json({
        message: 'Failed to create order',
        error: error.message,
        details: error.code ? `Database error code: ${error.code}` : 'Internal server error'
      });
    }
  } catch (err) {
    console.error('❌ Unexpected error in order creation:', err);
    console.error('Error details:', {
      message: err.message,
      code: err.code,
      name: err.name,
      stack: err.stack
    });
    return res.status(500).json({ 
      message: 'Failed to create order',
      error: err.message 
    });
  }
});

// Buy Now: create an order for a single product immediately (requires auth)
router.post('/buynow', auth, async (req, res) => {
  try {
    console.log('Buy Now Request Body:', req.body);
    const { productId, quantity = 1, shipping = {}, contact = {}, selectedSize, selectedPlanter, selectedPlanterColor } = req.body;

    // Basic validation
    if (!productId) return res.status(400).json({ message: 'productId is required' });
    if (!mongoose.Types.ObjectId.isValid(productId)) return res.status(400).json({ message: 'Invalid productId' });
    if (isNaN(quantity) || quantity < 1) return res.status(400).json({ message: 'Invalid quantity' });
    
    console.log('Finding product:', productId);
    const prod = await Product.findById(productId);
    if (!prod) return res.status(404).json({ message: 'Product not found' });
    if (prod.stock !== undefined && prod.stock < quantity) return res.status(400).json({ message: 'Insufficient stock' });

    console.log('Product sizeOptions:', prod.sizeOptions);
    console.log('Selected size:', selectedSize);
    
    // Validate size is provided only if product has size options
    if (prod.sizeOptions && prod.sizeOptions.length > 0 && !selectedSize) {
      return res.status(400).json({ message: 'Plant size is required' });
    }

    // Build order item (include selected options as productDetails)
    const price = prod.price || 0;
    const items = [{
      product: prod._id,
      quantity,
      price,
      selectedSize: selectedSize,
      selectedPlanter: selectedPlanter,
      selectedPlanterColor: selectedPlanterColor,
      productDetails: {
        name: prod.name || '',
        size: selectedSize,
        planterType: selectedPlanter || '-',
        color: selectedPlanterColor || '-',
        plantSize: prod.plantSize || null
      }
    }];

    // Calculate totals (basic)
    const subtotal = price * quantity;
    const total = subtotal; // taxes/shipping could be added here

    // sanitize contact email if present
    if (contact.email) {
      const email = String(contact.email).trim().toLowerCase();
      // simple regex check
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
        return res.status(400).json({ message: 'Invalid email format' });
      }
      contact.email = email;
    }

    // If user is authenticated, update profile if contact/shipping provided
    let user = null;
    if (req.user && req.user._id) {
      user = await User.findById(req.user._id);
      if (!user) return res.status(401).json({ message: 'User not found' });

      const allowed = {};
      if (contact.phone) allowed.phone = String(contact.phone).trim();
      if (contact.email) allowed.email = String(contact.email).trim().toLowerCase();
      if (shipping.address) allowed.address = String(shipping.address).trim();

      // Only update if fields provided and different
      let shouldSave = false;
      Object.keys(allowed).forEach(k => {
        if (allowed[k] && user[k] !== allowed[k]) {
          user[k] = allowed[k];
          shouldSave = true;
        }
      });
      if (shouldSave) await user.save();
    }

    // Prepare userDetails for the order. Order model requires userDetails fields.
    const userDetails = {
      name: '',
      email: '',
      phone: '',
      address: ''
    };

    if (user) {
      userDetails.name = user.name || '';
      userDetails.email = user.email || '';
      userDetails.phone = user.phone || '';
      userDetails.address = user.address || '';
    }

    // If contact/shipping provided, prefer those values for missing fields
    if (contact) {
      if (contact.name && contact.name.trim()) userDetails.name = contact.name.trim();
      if (contact.email && contact.email.trim()) userDetails.email = contact.email.trim();
      if (contact.phone && contact.phone.trim()) userDetails.phone = contact.phone.trim();
    }
    if (shipping) {
      const addrParts = [];
      if (shipping.address && shipping.address.trim()) addrParts.push(shipping.address.trim());
      if (shipping.city && shipping.city.trim()) addrParts.push(shipping.city.trim());
      if (shipping.state && shipping.state.trim()) addrParts.push(shipping.state.trim());
      if (shipping.zipCode && shipping.zipCode.trim()) addrParts.push(shipping.zipCode.trim());
      if (shipping.country && shipping.country.trim()) addrParts.push(shipping.country.trim());
      if (addrParts.length) userDetails.address = addrParts.join(', ');
    }

    console.log('userDetails prepared:', userDetails);
    
    // Validate required userDetails fields (schema requires them ALL)
    if (!userDetails.name || !userDetails.name.trim()) {
      return res.status(400).json({ message: 'Name is required for order', userDetails });
    }
    if (!userDetails.email || !userDetails.email.trim()) {
      return res.status(400).json({ message: 'Email is required for order', userDetails });
    }
    if (!userDetails.phone || !userDetails.phone.trim()) {
      return res.status(400).json({ message: 'Phone is required for order', userDetails });
    }
    if (!userDetails.address || !userDetails.address.trim()) {
      return res.status(400).json({ message: 'Address is required for order', userDetails });
    }

    const orderData = {
      user: user ? user._id : null,
      userDetails,
      items,
      subtotal,
      totalAmount: total,
      total,
      status: 'pending',
      paymentStatus: 'pending',
      shippingAddress: {
        street: shipping.street || shipping.address || '',
        city: shipping.city || '',
        state: shipping.state || '',
        zipCode: shipping.zipCode || shipping.zip || '',
        country: shipping.country || ''
      }
    };

    let order;
    try {
      console.log('Creating order with data:', JSON.stringify(orderData, null, 2));
      order = new Order(orderData);
      console.log('Order model created, about to save');
      await order.save();
      console.log('Order saved successfully:', order._id);
    } catch (dbErr) {
      console.error('Order save failed:', dbErr);
      console.error('Error details:', {
        code: dbErr.code,
        keyPattern: dbErr.keyPattern,
        keyValue: dbErr.keyValue,
        stack: dbErr.stack
      });

      // If it's a duplicate key error, try again (in case of concurrent orders)
      if (dbErr.code === 11000 && dbErr.keyPattern?.orderReference) {
        try {
          console.log('Retrying order creation due to duplicate reference');
          order = new Order(orderData);
          await order.save();
          console.log('Order retry successful:', order._id);
        } catch (retryErr) {
          console.error('Order save retry failed:', retryErr);
          return res.status(500).json({ 
            message: 'Failed to generate unique order reference',
            error: retryErr.message,
            details: retryErr.stack
          });
        }
      } else {
        return res.status(500).json({ 
          message: 'Database error while saving order',
          error: dbErr.message,
          details: dbErr.stack
        });
      }
    }

    // Reduce product stock if applicable (best-effort)
    try {
      if (typeof prod.stock === 'number') {
        prod.stock = Math.max(0, prod.stock - quantity);
        await prod.save();
      }
    } catch (e) {
      console.error('Failed to decrement stock:', e.message);
    }

    // Log and emit
    try {
      const { logActivity } = require('../services/activityLogger');
      await logActivity('user', req.user._id || null, 'created_order_buynow', { orderId: order._id.toString(), productId: productId.toString(), total });
    } catch (e) {
      console.error('Activity log failed:', e.message);
    }

    try {
      // Emit to any connected admin dashboards
      const io = socketConfig.getIO();
      io.emit('order_created', { orderId: order._id, userId: order.user, total, createdAt: order.createdAt });
    } catch (e) {
      // Non-fatal
      console.error('Socket emit failed:', e.message);
    }

    res.status(201).json(order);
  } catch (err) {
    console.error('Error in buynow:', err);
    // Return error message to help debugging (non-sensitive)
    res.status(500).json({ message: 'Failed to create buy-now order', error: err.message });
  }
});

// Get user's orders with pagination and product details
router.get('/', auth, async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    // SECURITY: Filter orders by authenticated user to prevent order leakage
    const [orders, total] = await Promise.all([
      Order.find({ user: req.user._id })
        .populate({
          path: 'items.product',
          select: 'name price images'
        })
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Order.countDocuments({ user: req.user._id })
    ]);

    res.json({
      orders,
      pagination: {
        current: page,
        pages: Math.ceil(total / limit),
        total
      }
    });
  } catch (err) {
    console.error('Error fetching orders:', err);
    res.status(500).json({ message: 'Failed to fetch orders' });
  }
});

// Get order by id with product details
router.get('/:id', auth, async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: 'Invalid order ID format' });
    }

    const order = await Order.findById(req.params.id)
      .populate({
        path: 'items.product',
        select: 'name price images'
      });

    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }

    // SECURITY: Verify order belongs to authenticated user before returning
    // This prevents users from accessing other users' orders
    if (!order.user || order.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized to view this order' });
    }

    res.json(order);
  } catch (err) {
    console.error('Error fetching order:', err);
    res.status(500).json({ message: 'Failed to fetch order details' });
  }
});

module.exports = router;
