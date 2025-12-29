const mongoose = require('mongoose');
require('dotenv').config();

async function deleteAllAdmins() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    const User = require('./models/mongodb/User');
    
    const result = await User.deleteMany({ role: 'admin' });
    console.log('Deleted admins:', result.deletedCount);
    
    await mongoose.disconnect();
  } catch (error) {
    console.error('Error:', error.message);
  }
}

deleteAllAdmins();
