const express = require('express');
const jwt = require('jsonwebtoken');
const Promotion = require('../models/mongodb/Promotion');
const router = express.Router();

function auth(req, res, next) {
  const auth = req.headers.authorization;
  if (!auth) return next(); // allow anonymous for email capture
  try {
    const decoded = jwt.verify(auth.split(' ')[1], process.env.JWT_SECRET);
    req.userId = decoded.id;
    next();
  } catch {
    next();
  }
}

// Unlock discount (email or coupon)
router.post('/unlock-discount', auth, async (req, res) => {
  const { email, couponCode } = req.body;
  const promo = await Promotion.create({
    email,
    userId: req.userId || null,
    couponCode: couponCode || null,
    status: couponCode ? 'applied' : 'email_captured',
    appliedAt: new Date()
  });
  res.json({ success: true, promotion: promo });
});

// Get all promotions (admin)
router.get('/', auth, async (req, res) => {
  const promos = await Promotion.findAll();
  res.json(promos);
});

module.exports = router;
