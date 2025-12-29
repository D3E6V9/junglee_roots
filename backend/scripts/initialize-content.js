const mongoose = require('mongoose');
const Content = require('../models/mongodb/Content');

/**
 * Initialize default content for the hero section
 * This script creates a default hero video content if none exists
 */
async function initializeContent() {
  try {
    // Check if Content model exists and is connected
    if (!mongoose.connection.readyState) {
      console.log('MongoDB connection not ready. Skipping content initialization.');
      return;
    }

    // Check if hero-video content already exists
    const existingHeroVideo = await Content.findOne({
      contentType: 'hero-video',
      status: 'published'
    });

    if (existingHeroVideo) {
      console.log('✓ Published hero video content already exists. Skipping initialization.');
      return;
    }

    // Check if any draft exists
    const draftContent = await Content.findOne({
      contentType: 'hero-video'
    }).sort({ createdAt: -1 });

    if (draftContent) {
      console.log('✓ Hero video content already exists (status: draft). Skipping initialization.');
      return;
    }

    // Create default hero video content (will be published after video upload)
    const defaultContent = new Content({
      contentType: 'hero-video',
      status: 'draft',
      video: {
        cloudinaryUrl: '',
        cloudinaryPublicId: '',
        thumbnail: '',
        sourceType: 'upload',
        uploadedAt: new Date()
      },
      overlay: {
        enabled: true,
        heading: 'Artistry in Miniature',
        subheading: 'Discover the ancient art of Bonsai cultivation. Handpicked specimens from around the world.',
        ctaText: 'Explore Collection',
        ctaLink: '/products',
        textPosition: 'center',
        backgroundColor: 'rgba(0, 0, 0, 0.3)'
      },
      playback: {
        autoplay: true,
        loop: true,
        muted: true,
        controls: false,
        preload: 'metadata'
      },
      metadata: {
        viewCount: 0,
        description: 'Hero video for Bonsai e-commerce platform',
        tags: ['hero', 'home', 'featured']
      }
    });

    const savedContent = await defaultContent.save();
    console.log(`✓ Default hero video content created: ${savedContent._id}`);
    console.log('  Status: draft (awaiting video upload)');
    console.log('  Next step: Upload video via Content Management admin panel');

  } catch (error) {
    console.error('Error initializing content:', error);
    // Don't throw - allow server to continue even if initialization fails
  }
}

// Export for use in server initialization
module.exports = { initializeContent };
