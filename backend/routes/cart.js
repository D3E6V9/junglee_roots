const express = require('express');
const jwt = require('jsonwebtoken');
const { Cart, CartItem } = require('../models/mongodb/Cart');
const Product = require('../models/mongodb/Product');
const router = express.Router();

// Use the standard auth middleware from middleware/auth.js
const auth = require('../middleware/auth');

// Get cart
router.get('/', auth, async (req, res) => {
  try {
    // SECURITY: Only fetch cart for authenticated user
    let cart = await Cart.findOne({ user: req.user._id }).populate('items.product');
    if (!cart) {
      cart = await Cart.create({ user: req.user._id });
    }
    res.json(cart);
  } catch (err) {
    console.error('Error fetching cart:', err);
    res.status(500).json({ message: 'Error fetching cart' });
  }
});



router.post('/', auth, async (req, res) => {
  try {
    const { productId, quantity, size, planter_type, color } = req.body;
    
    // Validate required fields
    if (!productId || !quantity || quantity < 1) {
      return res.status(400).json({ message: 'Invalid product or quantity' });
    }

    // Get product to check if size options exist
    const product = await Product.findById(productId);
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    // Validate size is provided only if product has size options
    if (product.sizeOptions && product.sizeOptions.length > 0 && !size) {
      return res.status(400).json({ message: 'Plant size is required' });
    }
    
    // SECURITY: Only add to cart for authenticated user
    let cart = await Cart.findOne({ user: req.user._id });
    if (!cart) {
      cart = await Cart.create({ user: req.user._id });
    }
    
    // Find item in cart.items array with matching product and options
    let item = cart.items.find(
      i => i.product.toString() === productId &&
           i.selectedSize === size &&
           i.selectedPlanter === planter_type &&
           i.selectedPlanterColor === color
    );
    
    if (item) {
      // If item exists, increase quantity
      item.quantity += quantity;
    } else {
      // Otherwise, add new item
      cart.items.push({
        product: productId,
        quantity,
        selectedSize: size,
        selectedPlanter: planter_type,
        selectedPlanterColor: color
      });
    }
    
    // Save cart to database
    await cart.save();
    
    // Populate product details before returning
    cart = await cart.populate('items.product');
    
    res.json(cart);
  } catch (err) {
    console.error('Error adding to cart:', err);
    res.status(500).json({ message: 'Error adding to cart', error: err.message });
  }
});

// Update item quantity
router.put('/:itemId', auth, async (req, res) => {
  try {
    const { quantity } = req.body;
    
    if (!quantity || quantity < 1) {
      return res.status(400).json({ message: 'Invalid quantity' });
    }
    
    // SECURITY: Only update items in authenticated user's cart
    const cart = await Cart.findOne({ user: req.user._id });
    if (!cart) {
      return res.status(404).json({ message: 'Cart not found' });
    }
    
    // Find item by _id
    const item = cart.items.id(req.params.itemId);
    if (!item) {
      return res.status(404).json({ message: 'Item not found' });
    }
    
    item.quantity = quantity;
    await cart.save();
    
    // Re-populate and return
    const updatedCart = await cart.populate('items.product');
    res.json(updatedCart);
  } catch (err) {
    console.error('Error updating cart item:', err);
    res.status(500).json({ message: 'Error updating item', error: err.message });
  }
});

// Remove item from cart
router.delete('/:itemId', auth, async (req, res) => {
  try {
    // SECURITY: Only remove items from authenticated user's cart
    const cart = await Cart.findOne({ user: req.user._id });
    if (!cart) {
      return res.status(404).json({ message: 'Cart not found' });
    }
    
    // Remove item from array
    cart.items.id(req.params.itemId).deleteOne();
    await cart.save();
    
    // Re-populate and return updated cart
    const updatedCart = await cart.populate('items.product');
    res.json(updatedCart);
  } catch (err) {
    console.error('Error removing from cart:', err);
    res.status(500).json({ message: 'Error removing item', error: err.message });
  }
});

module.exports = router;
