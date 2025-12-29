const express = require('express');
const jwt = require('jsonwebtoken');
const Product = require('../models/mongodb/Product');
const router = express.Router();

function auth(req, res, next) {
  const auth = req.headers.authorization;
  if (!auth) return res.status(401).json({ message: 'No token' });
  try {
    const decoded = jwt.verify(auth.split(' ')[1], process.env.JWT_SECRET);
    req.userId = decoded.id;
    next();
  } catch {
    res.status(401).json({ message: 'Invalid token' });
  }
}

// Get wishlist
router.get('/', auth, async (req, res) => {
  let wishlist = await Wishlist.findOne({ where: { userId: req.userId }, include: { model: WishlistItem, include: Product } });
  if (!wishlist) wishlist = await Wishlist.create({ userId: req.userId });
  res.json(wishlist);
});

// Add item
router.post('/', auth, async (req, res) => {
  const { productId, selectedSize, selectedPlanterType, selectedPlanterColor } = req.body;
  let wishlist = await Wishlist.findOne({ where: { userId: req.userId } });
  if (!wishlist) wishlist = await Wishlist.create({ userId: req.userId });
  let item = await WishlistItem.findOne({ where: { wishlistId: wishlist.id, productId, selectedSize, selectedPlanterType, selectedPlanterColor } });
  if (!item) {
    item = await WishlistItem.create({ wishlistId: wishlist.id, productId, selectedSize, selectedPlanterType, selectedPlanterColor });
  }
  res.json(await Wishlist.findOne({ where: { userId: req.userId }, include: { model: WishlistItem, include: Product } }));
});

// Remove item
router.delete('/:itemId', auth, async (req, res) => {
  await WishlistItem.destroy({ where: { id: req.params.itemId } });
  res.json({ success: true });
});

module.exports = router;
