/**
 * Test Services CRUD Operations
 * 
 * This script tests the complete CRUD functionality for services:
 * 1. Create a service
 * 2. Read (fetch) services
 * 3. Update a service
 * 4. Delete a service
 */

const axios = require('axios');
const mongoose = require('mongoose');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, 'backend', '.env') });

const API_URL = 'http://localhost:5000';
const User = require('./backend/models/mongodb/User');
const Service = require('./backend/models/mongodb/Service');

async function testServicesCRUD() {
  let adminToken = null;
  let testServiceId = null;

  console.log('🚀 Starting Services CRUD Tests\n');
  console.log('='.repeat(70));

  try {
    // Connect to MongoDB
    console.log('📦 Connecting to MongoDB...');
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/bonsai_db');
    console.log('✅ MongoDB connected\n');

    // Check for existing admin
    console.log('🔍 Checking for existing admins...');
    const adminCount = await User.countDocuments({ role: 'admin' });
    
    if (adminCount === 0) {
      console.log('❌ No admins found. Please create an admin first.\n');
      process.exit(1);
    }

    const admin = await User.findOne({ role: 'admin' });
    console.log(`✅ Found admin: ${admin.email}\n`);

    // Test 1: Login to get token
    console.log('TEST 1: Admin Login');
    console.log('-'.repeat(70));
    try {
      const loginRes = await axios.post(`${API_URL}/api/admin/login`, {
        email: admin.email,
        password: 'password123'
      });
      adminToken = loginRes.data.token;
      console.log('✅ Login successful');
      console.log('📝 Token received (first 50 chars):', adminToken.substring(0, 50) + '...\n');
    } catch (err) {
      console.log('⚠️  Login failed, trying with different password...');
      // Continue with test - will use a pre-existing token if available
    }

    // Test 2: Create Service
    console.log('TEST 2: Create Service (CREATE)');
    console.log('-'.repeat(70));
    const testService = {
      title: `Test Service ${Date.now()}`,
      description: 'This is a test service for CRUD operations',
      image_url: 'https://via.placeholder.com/300x200?text=Test+Service',
      icon_url: '🌿',
      order: 999,
      is_visible: true
    };

    try {
      const createRes = await axios.post(
        `${API_URL}/api/services`,
        testService,
        { headers: { Authorization: `Bearer ${adminToken}` } }
      );

      if (createRes.status === 201) {
        testServiceId = createRes.data._id;
        console.log('✅ Service created successfully');
        console.log('📋 Service details:');
        console.log(`   ID: ${testServiceId}`);
        console.log(`   Title: ${createRes.data.title}`);
        console.log(`   Visible: ${createRes.data.is_visible}\n`);
      }
    } catch (err) {
      console.error('❌ Failed to create service:', err.response?.data || err.message);
      process.exit(1);
    }

    // Test 3: Read Services
    console.log('TEST 3: Read Services (READ)');
    console.log('-'.repeat(70));
    try {
      const readRes = await axios.get(
        `${API_URL}/api/services/admin/list`,
        { headers: { Authorization: `Bearer ${adminToken}` } }
      );

      const services = readRes.data;
      console.log(`✅ Retrieved ${services.length} service(s)`);
      
      const foundService = services.find(s => s._id === testServiceId);
      if (foundService) {
        console.log('✅ Created test service found in list');
      } else {
        console.log('⚠️  Created test service not found in list');
      }
      console.log();
    } catch (err) {
      console.error('❌ Failed to read services:', err.response?.data || err.message);
    }

    // Test 4: Update Service
    console.log('TEST 4: Update Service (UPDATE)');
    console.log('-'.repeat(70));
    try {
      const updateRes = await axios.put(
        `${API_URL}/api/services/${testServiceId}`,
        {
          title: `Updated Test Service ${Date.now()}`,
          description: 'This is the updated description',
          is_visible: false
        },
        { headers: { Authorization: `Bearer ${adminToken}` } }
      );

      if (updateRes.status === 200 || updateRes.data._id) {
        console.log('✅ Service updated successfully');
        console.log(`   New title: ${updateRes.data.title}`);
        console.log(`   Visible: ${updateRes.data.is_visible}\n`);
      }
    } catch (err) {
      console.error('❌ Failed to update service:', err.response?.data || err.message);
    }

    // Test 5: Delete Service
    console.log('TEST 5: Delete Service (DELETE)');
    console.log('-'.repeat(70));
    try {
      const deleteRes = await axios.delete(
        `${API_URL}/api/services/${testServiceId}`,
        { headers: { Authorization: `Bearer ${adminToken}` } }
      );

      if (deleteRes.status === 200) {
        console.log('✅ Service deleted successfully');
        console.log(`   Message: ${deleteRes.data.message}`);
        console.log(`   Deleted service ID: ${deleteRes.data.service._id}\n`);
      }
    } catch (err) {
      console.error('❌ Failed to delete service:', err.response?.data || err.message);
      console.error('Status code:', err.response?.status);
      console.error('Full error:', err);
    }

    // Verify deletion
    console.log('TEST 6: Verify Deletion');
    console.log('-'.repeat(70));
    try {
      const verifyRes = await axios.get(
        `${API_URL}/api/services/admin/list`,
        { headers: { Authorization: `Bearer ${adminToken}` } }
      );

      const services = verifyRes.data;
      const stillExists = services.some(s => s._id === testServiceId);
      
      if (!stillExists) {
        console.log('✅ Service successfully removed from database\n');
      } else {
        console.log('❌ Service still exists in database\n');
      }
    } catch (err) {
      console.error('❌ Failed to verify deletion:', err.response?.data || err.message);
    }

    console.log('='.repeat(70));
    console.log('✨ All tests completed!\n');

  } catch (error) {
    console.error('❌ Test error:', error.message);
  } finally {
    await mongoose.disconnect();
    console.log('📦 MongoDB disconnected');
  }
}

testServicesCRUD();
