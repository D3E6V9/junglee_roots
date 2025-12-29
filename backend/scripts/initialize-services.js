const Service = require('../models/mongodb/Service');

/**
 * Initialize default services for the home page
 * This script creates default services if none exist
 */
async function initializeServices() {
  try {
    // Check if services already exist
    const existingCount = await Service.countDocuments();
    
    if (existingCount > 0) {
      console.log(`✓ Services already exist (${existingCount} total) - skipping initialization`);
      return;
    }

    // Create default services
    const defaultServices = [
      {
        title: 'Expert Guidance',
        description: 'Get personalized advice from our bonsai experts for your specific trees and climate conditions.',
        image_url: 'https://images.unsplash.com/photo-1518873858389-71b3573bbf5f?w=500&h=300&fit=crop',
        icon_url: '🌿',
        order: 0,
        is_visible: true
      },
      {
        title: 'Premium Quality Plants',
        description: 'Hand-selected bonsai trees and plants, guaranteed healthy and ready to thrive in your home.',
        image_url: 'https://images.unsplash.com/photo-1511207736387-db7221055313?w=500&h=300&fit=crop',
        icon_url: '🎋',
        order: 1,
        is_visible: true
      },
      {
        title: 'Custom Care Plans',
        description: 'Receive customized care instructions and maintenance schedules tailored to your plants.',
        image_url: 'https://images.unsplash.com/photo-1466721591766-74d440642117?w=500&h=300&fit=crop',
        icon_url: '📋',
        order: 2,
        is_visible: true
      },
      {
        title: 'Fast Shipping',
        description: 'Secure packaging and expedited shipping to ensure your plants arrive in perfect condition.',
        image_url: 'https://images.unsplash.com/photo-1526628653108-0874d5d1d4d5?w=500&h=300&fit=crop',
        icon_url: '📦',
        order: 3,
        is_visible: true
      }
    ];

    const created = await Service.insertMany(defaultServices);
    console.log(`✓ Successfully initialized ${created.length} default services`);
  } catch (error) {
    console.error('Error initializing services:', error);
    // Don't throw - allow server to continue even if initialization fails
  }
}

module.exports = { initializeServices };
