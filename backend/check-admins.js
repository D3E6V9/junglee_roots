const mongoose = require('mongoose');
require('dotenv').config();

async function checkAdmins() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    const User = require('./models/mongodb/User');
    
    const admins = await User.find({ role: 'admin' });
    console.log('Total admins:', admins.length);
    admins.forEach(admin => {
      console.log(`  - ${admin.name} (${admin.email}) - Verified: ${admin.emailVerified}`);
    });
    
    await mongoose.disconnect();
  } catch (error) {
    console.error('Error:', error.message);
  }
}

checkAdmins();
