const express = require('express');
const router = express.Router();
const promoService = require('../services/aiPromotionService');

// GET /api/ai/promotions - list all active promotions (safe read)
router.get('/promotions', async (req, res) => {
  try {
    const promos = await promoService.getAllPromotions();
    return res.json(promos);
  } catch (error) {
    console.error('AI promotions list error:', error);
    return res.status(500).json({ message: 'Server error' });
  }
});

// GET /api/ai/promotions/:code - get promotion by code
router.get('/promotions/:code', async (req, res) => {
  try {
    const promo = await promoService.getPromotionByCode(req.params.code);
    if (!promo) return res.status(404).json({ message: 'Not found' });
    return res.json(promo);
  } catch (error) {
    console.error('AI promotion get error:', error);
    return res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
