const express = require('express');
const router = express.Router();
const SocialLinks = require('../models/mongodb/SocialLinks');

// GET /api/ai/social-links - Public AI wrapper returning the same sanitized social links
router.get('/social-links', async (req, res) => {
  try {
    const links = await SocialLinks.getLinks();
    return res.json({
      instagram: links.instagram,
      facebook: links.facebook,
      youtube: links.youtube,
      linkedin: links.linkedin,
      tiktok: links.tiktok
    });
  } catch (error) {
    console.error('AI social links fetch error:', error);
    return res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
