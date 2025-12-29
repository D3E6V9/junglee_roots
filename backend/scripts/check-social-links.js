/**
 * Check and Manage Social Links
 * Lists current social links and allows adding new ones
 */

const mongoose = require('mongoose');
const SocialLinks = require('../models/mongodb/SocialLinks');

require('dotenv').config();

async function checkAndAddSocialLinks() {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB');

    // Check existing social links
    const existingSocialLinks = await SocialLinks.findOne({});

    if (existingSocialLinks) {
      console.log('\n📋 Current Social Links:');
      console.log(JSON.stringify(existingSocialLinks, null, 2));
    } else {
      console.log('\n⚠️  No social links found in database');
      console.log('Creating default social links...\n');

      // Create default social links
      const defaultLinks = new SocialLinks({
        instagram: 'https://instagram.com/jungleebonsai',
        facebook: 'https://facebook.com/jungleebonsai',
        twitter: 'https://twitter.com/jungleebonsai',
        youtube: 'https://youtube.com/@jungleebonsai',
        linkedin: 'https://linkedin.com/company/jungleebonsai',
        website: 'https://www.jungleebonsai.com'
      });

      const saved = await defaultLinks.save();
      console.log('✅ Default social links created:');
      console.log(JSON.stringify(saved, null, 2));
    }

    await mongoose.disconnect();
    console.log('\n✅ Disconnected from MongoDB');
  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  }
}

checkAndAddSocialLinks();
