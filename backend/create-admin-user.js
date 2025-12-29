require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('./models/mongodb/User');

async function createAdminUser() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB\n');

    const email = 'drjoshi.np369@gmail.com';
    const name = 'Dr Joshi';
    const password = 'Admin@123'; // Change this to your desired password

    // Check if user already exists
    let user = await User.findOne({ email });
    
    if (user) {
      console.log(`User with email ${email} already exists`);
      console.log(`Current role: ${user.role}`);
      
      if (user.role !== 'admin') {
        console.log(`\nUpgrading user to admin role...`);
        user.role = 'admin';
        user.isAdmin = true;
        await user.save();
        console.log(`✅ User upgraded to admin role`);
      }
    } else {
      console.log(`Creating new admin user with email: ${email}`);
      
      // Hash password
      const hashedPassword = await bcrypt.hash(password, 10);
      
      // Create new admin user
      const newUser = new User({
        email,
        name,
        password: hashedPassword,
        role: 'admin',
        isAdmin: true,
        emailVerified: true
      });
      
      await newUser.save();
      console.log(`✅ Admin user created successfully!`);
      console.log(`Email: ${email}`);
      console.log(`Name: ${name}`);
      console.log(`Temporary Password: ${password}`);
    }

    console.log('\n📋 Admin Users in Database:');
    console.log('================================');
    const admins = await User.find({ role: 'admin' }).select('email name role');
    admins.forEach((admin, i) => {
      console.log(`${i+1}. Email: ${admin.email}, Name: ${admin.name}`);
    });

    await mongoose.disconnect();
  } catch (err) {
    console.error('❌ Error:', err.message);
  }
}

createAdminUser();
