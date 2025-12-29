const express = require('express');
const router = express.Router();
const { Pool } = require('pg');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL
});

// Get daily metrics (optionally filter by date)
router.get('/daily-metrics', async (req, res) => {
  try {
    const { date } = req.query;
    const result = await pool.query(
      'SELECT * FROM daily_metrics WHERE metric_date = $1 ORDER BY metric_type',
      [date || new Date().toISOString().slice(0, 10)]
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get product analytics (optionally filter by date)
router.get('/product-analytics', async (req, res) => {
  try {
    const { date } = req.query;
    const result = await pool.query(
      'SELECT * FROM product_analytics WHERE metric_date = $1 ORDER BY product_id',
      [date || new Date().toISOString().slice(0, 10)]
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get recent events (limit 100)
router.get('/events', async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT * FROM events ORDER BY timestamp DESC LIMIT 100'
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * POST /api/analytics/page-view
 * Track page views from frontend
 * Logs page_view activity to MongoDB ActivityLog
 */
router.post('/page-view', async (req, res) => {
  try {
    const { page, referrer } = req.body;
    const { logActivity } = require('../services/activityLogger');
    
    const userId = req.user?._id || null;
    const actorType = req.user ? 'user' : 'guest';
    
    await logActivity(actorType, userId, 'page_view', {
      page: page || 'unknown',
      referrer: referrer || null,
      userAgent: req.headers['user-agent']
    });
    
    res.json({ success: true, message: 'Page view logged' });
  } catch (err) {
    console.error('Error logging page view:', err);
    // Don't fail the request if logging fails
    res.status(200).json({ success: true, message: 'Page view logged (with error)' });
  }
});

module.exports = router;
