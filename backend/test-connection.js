const mongoose = require('mongoose');
require('dotenv').config();

async function testConnection() {
  try {
    console.log('Testing MongoDB Connection...');
    console.log('URI:', process.env.MONGODB_URI.substring(0, 50) + '...');
    
    const uri = process.env.MONGODB_URI;
    
    const options = {
      serverSelectionTimeoutMS: 5000,
      connectTimeoutMS: 5000,
      socketTimeoutMS: 5000,
      useNewUrlParser: true,
      useUnifiedTopology: true,
      ssl: true,
      tls: true,
      tlsAllowInvalidCertificates: true
    };

    // Set up event handlers
    mongoose.connection.on('connecting', () => {
      console.log('Connecting...');
    });

    mongoose.connection.on('connected', () => {
      console.log('✓ Connected to MongoDB');
    });

    mongoose.connection.on('error', (err) => {
      console.error('✗ Connection error:', err.message);
      if (err.message.includes('getaddrinfo')) {
        console.error('Network error - cannot resolve host. Check internet connection.');
      }
      if (err.message.includes('whitelisted')) {
        console.error('IP not whitelisted in MongoDB Atlas. Add your IP to the security list.');
      }
    });

    console.log('\nAttempting to connect...');
    const start = Date.now();
    
    await mongoose.connect(uri, options);
    
    const elapsed = Date.now() - start;
    console.log(`✓ Connection successful in ${elapsed}ms`);
    
    // Test a simple query
    const admin = await mongoose.connection.db.admin();
    const status = await admin.serverStatus();
    console.log('✓ Server status retrieved successfully');
    console.log('MongoDB version:', status.version);
    
    await mongoose.disconnect();
    console.log('✓ Disconnected successfully');
    process.exit(0);
    
  } catch (error) {
    console.error('✗ Connection failed:', error.message);
    console.error('\nTroubleshooting steps:');
    console.error('1. Check your internet connection');
    console.error('2. Verify MONGODB_URI in .env file is correct');
    console.error('3. Check if your IP is whitelisted in MongoDB Atlas:');
    console.error('   - Go to https://cloud.mongodb.com');
    console.error('   - Select your cluster');
    console.error('   - Click "Network Access"');
    console.error('   - Add your current IP address');
    console.error('4. Verify MongoDB username and password are correct');
    process.exit(1);
  }
}

testConnection();
