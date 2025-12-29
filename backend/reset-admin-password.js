require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('./models/mongodb/User');

async function resetPassword() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB\n');

    const email = 'drjoshi.np369@gmail.com';
    const newPassword = 'Admin@123456'; // Change this to your desired password

    const user = await User.findOne({ email });
    
    if (!user) {
      console.log('❌ User not found');
      process.exit(1);
    }

    console.log(`Resetting password for: ${user.email}`);
    console.log(`Name: ${user.name}`);
    console.log(`Role: ${user.role}\n`);

    // Hash the new password
    const hashedPassword = await bcrypt.hash(newPassword, 10);
    user.password = hashedPassword;
    
    await user.save();
    
    console.log('✅ Password reset successfully!');
    console.log(`\nNew credentials:`);
    console.log(`Email: ${email}`);
    console.log(`Password: ${newPassword}`);
    console.log('\n⚠️  Please change this password after your first login for security!');

    await mongoose.disconnect();
  } catch (err) {
    console.error('❌ Error:', err.message);
    process.exit(1);
  }
}

resetPassword();
