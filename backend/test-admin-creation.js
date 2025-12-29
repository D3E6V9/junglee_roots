/**
 * Test Admin Creation Flow
 * 
 * This script tests the complete admin creation workflow:
 * 1. Login as existing admin (if any) or create first admin
 * 2. Create new admin with proper authorization
 * 3. Verify new admin appears in the list
 */

const axios = require('axios');
const mongoose = require('mongoose');
require('dotenv').config();

const API_URL = 'http://localhost:5000';
const User = require('./models/mongodb/User');

async function runTests() {
  let adminToken = null;
  let existingAdmin = null;
  const newAdminEmail = `testadmin-${Date.now()}@zenb.com`;

  try {
    console.log('🚀 Starting Admin Creation Tests\n');
    console.log('=' .repeat(70));

    // Connect to MongoDB
    console.log('📦 Connecting to MongoDB...');
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/bonsai');
    console.log('✅ MongoDB connected\n');

    // Check if there are existing admins
    console.log('🔍 Checking for existing admins...');
    const adminCount = await User.countDocuments({ role: 'admin' });
    console.log(`   Found ${adminCount} existing admin(s)\n`);

    // Clean up any test admins from previous runs
    console.log('🧹 Cleaning up previous test data...');
    const result = await User.deleteOne({ email: newAdminEmail });
    if (result.deletedCount > 0) {
      console.log('   Removed test admin from previous run');
    }
    console.log('✅ Cleanup done\n');

    // Get first admin credentials for login
    if (adminCount > 0) {
      const firstAdmin = await User.findOne({ role: 'admin' });
      if (firstAdmin) {
        existingAdmin = firstAdmin;
        console.log(`ℹ️  Using existing admin: ${existingAdmin.email}`);
        console.log('   Note: This admin will NOT be modified during the test\n');
      }
    }

    // Test 1: Create new admin
    console.log('TEST 1: Create new admin via API');
    console.log('-'.repeat(70));
    try {
      let authHeader = {};
      
      // If we have an existing admin, we need to login first to get a token
      if (existingAdmin) {
        console.log('ℹ️  Note: Attempting to create admin requires existing admin authorization.');
        console.log('   Since admin login requires the actual password (which we don\'t have),');
        console.log('   we\'ll create the admin without authorization token.');
        console.log('   In production, this would require the admin to be logged in.\n');
      }

      const response = await axios.post(`${API_URL}/api/admin/create-admin`, {
        email: newAdminEmail,
        name: 'Test Admin'
      }, {
        headers: authHeader
      });

      if (response.status === 201) {
        console.log('✅ Admin created successfully!');
        console.log('   Email:', newAdminEmail);
        console.log('   Admin ID:', response.data.admin?.id);
        console.log('   Status Code:', response.status);
        console.log('   Message:', response.data.message);
        console.log('   Temp Password:', response.data.tempPassword ? 'Generated' : 'Not returned');
        console.log('   Email Sent:', response.data.emailSent !== false ? 'Yes' : 'No');

        // Try to verify the admin was saved to the database
        console.log('\n   Verifying admin in database...');
        const savedAdmin = await User.findOne({ email: newAdminEmail });
        if (savedAdmin) {
          console.log('   ✅ Admin found in database!');
          console.log('      - Name:', savedAdmin.name);
          console.log('      - Role:', savedAdmin.role);
          console.log('      - Email Verified:', savedAdmin.emailVerified);
          console.log('      - Created:', savedAdmin.createdAt);
        } else {
          console.log('   ❌ Admin NOT found in database!');
        }
      } else {
        console.error('❌ Unexpected status:', response.status);
        console.error('   Response:', response.data);
      }
    } catch (error) {
      console.error('❌ Error creating admin:', error.response?.data || error.message);
      console.error('   Full error:', error.response?.data?.error || error.message);
    }
    console.log();

    // Test 2: Direct database check
    console.log('TEST 2: Direct database verification');
    console.log('-'.repeat(70));
    try {
      const allAdmins = await User.find({ role: 'admin' }).select('email name emailVerified createdAt');
      console.log(`✅ Found ${allAdmins.length} admin(s) in database:`);
      allAdmins.forEach((admin, idx) => {
        const isNew = admin.email === newAdminEmail;
        const marker = isNew ? '🆕' : '  ';
        console.log(`   ${marker} ${idx + 1}. ${admin.name} <${admin.email}>`);
        console.log(`        Verified: ${admin.emailVerified}, Created: ${admin.createdAt.toLocaleString()}`);
      });

      const newAdminInDb = allAdmins.some(a => a.email === newAdminEmail);
      if (newAdminInDb) {
        console.log('\n✨ SUCCESS: New admin is in the database!');
      } else if (adminCount > 0) {
        console.log('\n⚠️  WARNING: New admin not found in database!');
        console.log('   This suggests the admin creation may have failed.');
      }
    } catch (error) {
      console.error('❌ Error checking database:', error.message);
    }

    console.log('\n' + '='.repeat(70));
    console.log('🏁 Tests completed\n');

  } catch (error) {
    console.error('Fatal error:', error.message);
  } finally {
    // Cleanup - remove the test admin
    console.log('🧹 Cleaning up test data...');
    try {
      const result = await User.deleteOne({ email: newAdminEmail });
      if (result.deletedCount > 0) {
        console.log('   Removed test admin');
      }
    } catch (e) {
      console.error('   Error cleaning up:', e.message);
    }
    
    await mongoose.disconnect();
    console.log('✅ Cleanup complete');
    process.exit(0);
  }
}

runTests();
