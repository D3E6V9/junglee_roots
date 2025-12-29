const express = require('express');
const router = express.Router();
const { getDashboardStats, getDetailedAnalytics } = require('../../services/analytics');
const auth = require('../../middleware/adminAuth');

// Get dashboard statistics
router.get('/stats', auth, async (req, res) => {
  try {
    const stats = await getDashboardStats();
    res.json(stats);
  } catch (error) {
    console.error('Error fetching dashboard stats:', error);
    res.status(500).json({ error: 'Failed to fetch dashboard statistics' });
  }
});

// Get detailed analytics for specific metrics
router.get('/analytics/:metric', auth, async (req, res) => {
  try {
    const { metric } = req.params;
    const timeframe = req.query.timeframe || 'daily';
    const analytics = await getDetailedAnalytics(metric, timeframe);
    res.json(analytics);
  } catch (error) {
    console.error('Error fetching analytics:', error);
    res.status(500).json({ error: 'Failed to fetch analytics data' });
  }
});

module.exports = router;
