/**
 * Clear Activity Logs for Performance Metrics Testing
 * Removes all activity logs to start fresh for testing the new logging system
 * 
 * Usage: node clear-activity-logs.js
 */

require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const mongoose = require('mongoose');
const ActivityLog = require('../models/mongodb/ActivityLog');

async function clearActivityLogs() {
  try {
    // Connect to MongoDB using env variables
    const mongoUrl = process.env.MONGODB_URI;
    if (!mongoUrl) {
      throw new Error('MONGODB_URI not found in .env file');
    }
    
    console.log('🔗 Connecting to MongoDB...');
    await mongoose.connect(mongoUrl, { 
      serverSelectionTimeoutMS: 5000,
      socketTimeoutMS: 5000
    });
    console.log('✅ Connected to MongoDB');

    // Count current logs
    const countBefore = await ActivityLog.countDocuments({});
    console.log(`📊 Current activity logs: ${countBefore}`);

    // Delete all logs
    const result = await ActivityLog.deleteMany({});
    console.log(`🗑️  Deleted ${result.deletedCount} activity logs`);

    // Verify deletion
    const countAfter = await ActivityLog.countDocuments({});
    console.log(`✅ Remaining activity logs: ${countAfter}`);

    console.log('\n🎯 Activity logs cleared successfully!');
    console.log('📝 Ready to test the new logging system from scratch.\n');

    await mongoose.disconnect();
    process.exit(0);
  } catch (error) {
    console.error('❌ Error clearing activity logs:', error.message);
    process.exit(1);
  }
}

// Run the script
clearActivityLogs();
