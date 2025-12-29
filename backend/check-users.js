require('dotenv').config();
const mongoose = require('mongoose');
const User = require('./models/mongodb/User');

async function checkAdmins() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB\n');
    
    const admins = await User.find({ role: 'admin' }).select('email name role');
    console.log('📋 Admin Users in Database:');
    console.log('================================');
    if (admins.length === 0) {
      console.log('❌ No admin users found!');
    } else {
      admins.forEach((admin, i) => {
        console.log(`${i+1}. Email: ${admin.email}, Name: ${admin.name}, Role: ${admin.role}`);
      });
    }
    
    console.log('\n📋 All Users in Database (first 10):');
    console.log('================================');
    const allUsers = await User.find().select('email name role').limit(10);
    if (allUsers.length === 0) {
      console.log('❌ No users found!');
    } else {
      allUsers.forEach((user, i) => {
        console.log(`${i+1}. Email: ${user.email}, Name: ${user.name}, Role: ${user.role}`);
      });
    }
    
    await mongoose.disconnect();
  } catch (err) {
    console.error('Error:', err.message);
  }
}
checkAdmins();
