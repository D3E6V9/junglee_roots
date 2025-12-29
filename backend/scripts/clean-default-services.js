const mongoose = require('mongoose');
const Service = require('../models/mongodb/Service');
require('dotenv').config();

/**
 * Clean script to remove all default/hardcoded services from the database
 * Only keeps services that were explicitly created by admins
 */
async function cleanDefaultServices() {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/bonsai_db');
    console.log('Connected to MongoDB');

    // Default service names to remove
    const defaultServiceNames = [
      'Bonsai Care',
      'Workshops',
      'Custom Pottery',
      'Styling Sessions'
    ];

    // Remove these services from the database
    const result = await Service.deleteMany({
      title: { $in: defaultServiceNames }
    });

    console.log(`✅ Deleted ${result.deletedCount} default services`);

    // Show remaining services
    const remaining = await Service.find().sort({ order: 1 });
    console.log(`📋 Remaining services in database (${remaining.length}):`);
    remaining.forEach((service, index) => {
      console.log(`  ${index + 1}. ${service.title} (visible: ${service.is_visible})`);
    });

    await mongoose.connection.close();
    console.log('✅ Database cleanup complete');
    process.exit(0);
  } catch (error) {
    console.error('❌ Error cleaning database:', error);
    process.exit(1);
  }
}

cleanDefaultServices();
