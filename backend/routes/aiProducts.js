const express = require('express');
const router = express.Router();
const aiService = require('../services/aiProductService');

// Public endpoint for a single product: returns ONLY allowed fields
router.get('/product/:id', async (req, res) => {
  try {
    const product = await aiService.getProductById(req.params.id);
    if (!product) return res.status(404).json({ message: 'Not found' });
    return res.json(product);
  } catch (error) {
    console.error('AI product get error:', error);
    return res.status(500).json({ message: 'Server error' });
  }
});

// Public search endpoint for products (safe/limited)
router.get('/products', async (req, res) => {
  try {
    const { search, limit } = req.query;
    const results = await aiService.searchProducts({ search, limit });
    return res.json(results);
  } catch (error) {
    console.error('AI products search error:', error);
    return res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
