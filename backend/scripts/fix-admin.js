const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

// MongoDB connection URL
const MONGODB_URI = 'mongodb://localhost:27017/bonsai';

// Admin user data
const adminData = {
  email: 'admin@bonsai.com',
  password: 'admin123',
  name: 'Admin',
  role: 'admin'
};

async function createAdminUser() {
  try {
    // Connect to MongoDB
    await mongoose.connect(MONGODB_URI);
    console.log('Connected to MongoDB');

    // Get the users collection
    const db = mongoose.connection.db;
    const users = db.collection('users');

    // Hash the password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(adminData.password, salt);

    // Create or update admin user
    const result = await users.updateOne(
      { email: adminData.email },
      {
        $set: {
          ...adminData,
          password: hashedPassword,
          updatedAt: new Date(),
          createdAt: new Date()
        }
      },
      { upsert: true }
    );

    console.log('Admin user created/updated:', result);

    // Verify the user was created
    const adminUser = await users.findOne({ email: adminData.email });
    console.log('Admin user details:', {
      email: adminUser.email,
      role: adminUser.role,
      hasPassword: !!adminUser.password
    });

  } catch (error) {
    console.error('Error:', error);
  } finally {
    await mongoose.connection.close();
    console.log('MongoDB connection closed');
  }
}

createAdminUser();
