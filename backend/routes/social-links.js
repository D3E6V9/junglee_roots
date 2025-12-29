const express = require('express');
const router = express.Router();
const SocialLinks = require('../models/mongodb/SocialLinks');
const adminAuth = require('../middleware/adminAuth');

// GET /api/social-links - Public endpoint to fetch social links
router.get('/social-links', async (req, res) => {
  try {
    const links = await SocialLinks.getLinks();
    res.json({
      instagram: links.instagram,
      facebook: links.facebook,
      youtube: links.youtube,
      linkedin: links.linkedin,
      tiktok: links.tiktok
    });
  } catch (error) {
    console.error('Error fetching social links:', error);
    res.status(500).json({ message: 'Error fetching social links' });
  }
});

// POST /api/admin/social-links - Admin endpoint to update social links
router.post('/admin/social-links', adminAuth, async (req, res) => {
  try {
    const { instagram, facebook, youtube, linkedin, tiktok } = req.body;
    
    const links = await SocialLinks.updateLinks({
      instagram: instagram || 'https://instagram.com',
      facebook: facebook || 'https://facebook.com',
      youtube: youtube || 'https://youtube.com',
      linkedin: linkedin || 'https://linkedin.com',
      tiktok: tiktok || 'https://tiktok.com'
    });

    res.json({
      message: 'Social links updated successfully',
      data: {
        instagram: links.instagram,
        facebook: links.facebook,
        youtube: links.youtube,
        linkedin: links.linkedin,
        tiktok: links.tiktok
      }
    });
  } catch (error) {
    console.error('Error updating social links:', error);
    res.status(500).json({ message: 'Error updating social links' });
  }
});

// GET /api/admin/social-links - Admin endpoint to get current social links
router.get('/admin/social-links', adminAuth, async (req, res) => {
  try {
    const links = await SocialLinks.getLinks();
    res.json({
      instagram: links.instagram,
      facebook: links.facebook,
      youtube: links.youtube,
      linkedin: links.linkedin,
      tiktok: links.tiktok
    });
  } catch (error) {
    console.error('Error fetching social links:', error);
    res.status(500).json({ message: 'Error fetching social links' });
  }
});

// TEMPORARY: Public endpoint to update social links (for debugging only)
// Remove this route after validation
router.post('/social-links/update-temp', async (req, res) => {
  try {
    const { instagram, facebook, youtube, linkedin, tiktok } = req.body || {};
    const links = await SocialLinks.updateLinks({
      instagram: instagram || 'https://instagram.com',
      facebook: facebook || 'https://facebook.com',
      youtube: youtube || 'https://youtube.com',
      linkedin: linkedin || 'https://linkedin.com',
      tiktok: tiktok || 'https://tiktok.com'
    });
    res.json({ message: 'Temporary update applied', data: links });
  } catch (err) {
    console.error('Temp update error:', err);
    res.status(500).json({ message: 'Temp update failed' });
  }
});

module.exports = router;
