/**
 * Reset Analytics Data
 * Deletes all orders, abandoned carts, and activity logs to reset analytics completely
 * This will make the system start fresh calculations from tomorrow
 */

const mongoose = require('mongoose');
const Order = require('../models/mongodb/Order');
const { Cart } = require('../models/mongodb/Cart');
const ActivityLog = require('../models/mongodb/ActivityLog');

require('dotenv').config();

async function resetAnalytics() {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB');

    // Get counts before deletion
    const orderCount = await Order.countDocuments({});
    const cartCount = await Cart.countDocuments({});
    const activityCount = await ActivityLog.countDocuments({});
    
    console.log(`📊 Current data in database:`);
    console.log(`   - Orders: ${orderCount}`);
    console.log(`   - Abandoned Carts: ${cartCount}`);
    console.log(`   - Activity Logs: ${activityCount}`);

    if (orderCount === 0 && cartCount === 0 && activityCount === 0) {
      console.log('\n✨ Analytics already clean! Nothing to delete.');
      await mongoose.disconnect();
      return;
    }

    // Confirm deletion
    console.log('\n⚠️  WARNING: About to delete ALL analytics data!');
    console.log('This will reset:');
    console.log('  - All orders');
    console.log('  - All abandoned carts');
    console.log('  - All activity logs');
    console.log('\nProceeding with deletion...\n');

    // Delete orders
    const orderResult = await Order.deleteMany({});
    console.log(`✅ Deleted ${orderResult.deletedCount} orders`);

    // Delete abandoned carts
    const cartResult = await Cart.deleteMany({});
    console.log(`✅ Deleted ${cartResult.deletedCount} abandoned carts`);

    // Delete activity logs
    const activityResult = await ActivityLog.deleteMany({});
    console.log(`✅ Deleted ${activityResult.deletedCount} activity logs`);

    // Verify deletion
    const ordersAfter = await Order.countDocuments({});
    const cartsAfter = await Cart.countDocuments({});
    const activityAfter = await ActivityLog.countDocuments({});
    
    console.log(`\n✅ Verification:`);
    console.log(`   - Orders remaining: ${ordersAfter}`);
    console.log(`   - Carts remaining: ${cartsAfter}`);
    console.log(`   - Activity logs remaining: ${activityAfter}`);

    if (ordersAfter === 0 && cartsAfter === 0) {
      console.log('\n🎉 Analytics reset complete!');
      console.log('📈 All metrics will now show 0 values');
      console.log('🛒 Cart Abandonment Funnel will be empty');
      console.log('📊 Ready for fresh data collection from tomorrow\n');
    }

    await mongoose.disconnect();
    console.log('✅ Disconnected from MongoDB');
  } catch (error) {
    console.error('❌ Error resetting analytics:', error.message);
    process.exit(1);
  }
}

resetAnalytics();
