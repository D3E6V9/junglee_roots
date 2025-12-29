const mongoose = require('mongoose');
require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });

let isConnecting = false;

const connectMongoDB = async (retryCount = 0) => {
  // Prevent multiple simultaneous connection attempts
  if (isConnecting) {
    console.log('Connection attempt already in progress...');
    return;
  }

  try {
    isConnecting = true;

    // If already connected, return the existing connection
    if (mongoose.connection.readyState === 1) {
      console.log('Already connected to MongoDB');
      isConnecting = false;
      return mongoose.connection;
    }

    console.log('Connecting to MongoDB...');
    
    // Clear any existing connections
    try {
      await mongoose.connection.close();
    } catch (err) {
      console.log('No existing connection to close');
    }
    
    const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/bonsai_db';
    
    console.log('Using MongoDB URI:', uri.split('@')[0] + '@...' + (uri.includes('localhost') ? 'localhost' : 'atlas'));
    
    const options = {
      dbName: 'bonsai_db',
      serverSelectionTimeoutMS: 30000,
      connectTimeoutMS: 30000,
      socketTimeoutMS: 60000,
      maxPoolSize: 10,
      minPoolSize: 2,
      retryWrites: true,
      w: 'majority',
      autoIndex: true,
      autoCreate: true,
      retryReads: true,
      monitorCommands: true,
    };

    // Add SSL/TLS options for MongoDB Atlas
    if (!uri.includes('localhost')) {
      // Disable strict SSL verification for Windows compatibility
      process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0';
      
      options.ssl = true;
      options.tls = true;
      // Allow invalid certificates due to Windows OpenSSL issues
      options.tlsAllowInvalidCertificates = true;
      options.tlsAllowInvalidHostnames = true;
      
      // Extract and set replica set
      if (uri.includes('replicaSet=')) {
        const replicaSetMatch = uri.match(/replicaSet=([^&]*)/);
        if (replicaSetMatch) {
          options.replicaSet = replicaSetMatch[1];
        }
      }
      
      // Use minimal server API
      options.serverApi = {
        version: '1',
        strict: false,
        deprecationErrors: false
      };
    }

    // Set up connection event handlers before connecting
    mongoose.connection.on('error', (err) => {
      console.error('MongoDB connection error:', err);
      if (err.message.includes('IP that isn\'t whitelisted')) {
        console.error('\x1b[31m%s\x1b[0m', 'ERROR: Your IP address is not whitelisted in MongoDB Atlas');
        console.log('\x1b[33m%s\x1b[0m', 'Please add your IP address to the whitelist:');
        console.log('1. Go to MongoDB Atlas (https://cloud.mongodb.com)');
        console.log('2. Click on Network Access');
        console.log('3. Click Add IP Address');
        console.log('4. Click Add Current IP Address\n');
      }
    });

    mongoose.connection.on('disconnected', () => {
      console.log('MongoDB disconnected');
      if (retryCount < 3) {
        setTimeout(() => connectMongoDB(retryCount + 1), 5000);
      }
    });

    // Connect to MongoDB
    const connection = await mongoose.connect(uri, options);
    console.log('Connected to MongoDB Atlas successfully');

    // Ensure indexes are created with sparse option for username
    const User = require('../models/mongodb/User');
    await User.collection.createIndex({ username: 1 }, { unique: true, sparse: true });
    
    // Create indexes after connection is confirmed
    try {
      // Load models
      const Product = require('../models/mongodb/Product');
      const Order = require('../models/mongodb/Order');
      
      // Create indexes
      const indexPromises = [
        User.collection.createIndex({ email: 1 }, { unique: true }),
        Product.collection.createIndex({ category: 1 }),
        Product.collection.createIndex({ status: 1 }),
        Order.collection.createIndex({ user: 1 }),
        Order.collection.createIndex({ status: 1 })
      ];
      
      await Promise.all(indexPromises);
      console.log('Database indexes created successfully');
    } catch (error) {
      console.error('Error creating indexes:', error);
      // Don't throw the error, as indexes can be created later
    }

    isConnecting = false;
    return connection;
  } catch (error) {
    console.error('MongoDB connection error:', error);
    if (retryCount < 3) {
      console.log(`Retrying connection... (Attempt ${retryCount + 1}/3)`);
      await new Promise(resolve => setTimeout(resolve, 5000));
      return connectMongoDB(retryCount + 1);
    }
    throw error;
  }
};

// Handle process termination
process.on('SIGINT', async () => {
  try {
    await mongoose.connection.close();
    console.log('MongoDB connection closed through app termination');
    process.exit(0);
  } catch (err) {
    console.error('Error closing MongoDB connection:', err);
    process.exit(1);
  }
});

module.exports = connectMongoDB;
