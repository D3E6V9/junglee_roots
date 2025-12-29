const express = require('express');
const Product = require('../models/mongodb/Product');
const adminAuth = require('../middleware/adminAuth');
const { logActivity } = require('../services/activityLogger');
const router = express.Router();

// Get all products (regardless of status)
router.get('/', async (req, res) => {
  try {
    const { search, category, minPrice, maxPrice } = req.query;
    
    const query = {};
    
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } }
      ];
    }
    if (category) query.category = category;
    if (minPrice || maxPrice) {
      query.price = {};
      if (minPrice) query.price.$gte = parseFloat(minPrice);
      if (maxPrice) query.price.$lte = parseFloat(maxPrice);
    }

    console.log('Fetching products with query:', JSON.stringify(query));
    const products = await Product.find(query);
    console.log('Found products:', products.length);
    
    // Transform products to include tags
    const productsWithTags = products.map(product => {
      const obj = product.toObject();
      const tags = [];
      if (obj.badges && Array.isArray(obj.badges)) tags.push(...obj.badges);
      if (obj.featured) tags.push('featured');
      if (obj.newArrival) tags.push('new');
      return { ...obj, tags };
    });
    
    res.json(productsWithTags);
  } catch (error) {
    console.error('Error fetching products:', error);
    res.status(500).json({ message: 'Failed to fetch products', error: error.message });
  }
});

// Get product by id
router.get('/:id', async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ message: 'Not found' });

    // Log product view - track both authenticated and anonymous users
    try {
      const userId = req.user?._id || null;
      const actorType = req.user ? 'user' : 'guest';
      await logActivity(actorType, userId, 'product_view', { 
        productId: product._id.toString(),
        productName: product.name,
        category: product.category
      });
    } catch (logErr) {
      console.error('Failed to log product view:', logErr);
      // Don't fail the request if logging fails
    }

    // Add tags to the product
    const productObj = product.toObject();
    const tags = [];
    if (productObj.badges && Array.isArray(productObj.badges)) tags.push(...productObj.badges);
    if (productObj.featured) tags.push('featured');
    if (productObj.newArrival) tags.push('new');

    console.log('Backend returning product:', productObj.name);
    console.log('Product images:', productObj.images);
    console.log('Product images length:', productObj.images?.length);
    console.log('Product notification:', productObj.notification);
    console.log('Notification active?', productObj.notification?.active);
    console.log('Notification message?', productObj.notification?.message);

    res.json({ ...productObj, tags });
  } catch (error) {
    console.error('Error fetching product:', error);
    res.status(500).json({ message: 'Failed to fetch product', error: error.message });
  }
});

// Create product
router.post('/', adminAuth, async (req, res) => {
  try {
    const {
      name, description, price, originalPrice, stock, category,
      status, sizeOptions, planterOptions, planterColors, image_url,
      featured, newArrival, badges, notification
    } = req.body;

    const product = await Product.create({
      name,
      description,
      price: parseFloat(price),
      originalPrice: originalPrice ? parseFloat(originalPrice) : null,
      stock: parseInt(stock),
      category,
      status,
      sizeOptions,
      planterOptions,
      planterColors,
      image_url,
      featured,
      newArrival,
      badges,
      notification
    });

    // Add tags to the response
    const productObj = product.toObject();
    const tags = [];
    if (badges && Array.isArray(badges)) tags.push(...badges);
    if (featured) tags.push('featured');
    if (newArrival) tags.push('new');

    res.status(201).json({ ...productObj, tags });
  } catch (error) {
    console.error('Error creating product:', error);
    res.status(400).json({ message: 'Failed to create product', error: error.message });
  }
});

// Update product
router.put('/:id', adminAuth, async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ message: 'Product not found' });
    
    await product.updateOne(req.body, { new: true });
    const updatedProduct = await Product.findById(req.params.id);
    
    // Add tags to the response
    const productObj = updatedProduct.toObject();
    const tags = [];
    if (productObj.badges && Array.isArray(productObj.badges)) tags.push(...productObj.badges);
    if (productObj.featured) tags.push('featured');
    if (productObj.newArrival) tags.push('new');

    res.json({ ...productObj, tags });
  } catch (error) {
    console.error('Error updating product:', error);
    res.status(400).json({ message: 'Failed to update product', error: error.message });
  }
});

// Delete product
router.delete('/:id', adminAuth, async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ message: 'Product not found' });
    
    await product.deleteOne();
    res.json({ message: 'Product deleted successfully' });
  } catch (error) {
    console.error('Error deleting product:', error);
    res.status(500).json({ message: 'Failed to delete product', error: error.message });
  }
});

module.exports = router;
