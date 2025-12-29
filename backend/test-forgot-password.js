require('dotenv').config();
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const User = require('./models/mongodb/User');
const { sendPasswordResetEmail } = require('./utils/emailService');

const MONGODB_URI = process.env.MONGODB_URI;

async function testForgotPassword() {
  try {
    console.log('1. Connecting to MongoDB...');
    await mongoose.connect(MONGODB_URI);
    console.log('✅ Connected to MongoDB');

    // Find an admin user
    console.log('\n2. Finding admin user with email: drjoshi.np369@gmail.com');
    const user = await User.findOne({ email: 'drjoshi.np369@gmail.com', role: 'admin' });
    
    if (!user) {
      console.log('❌ No admin user found with that email');
      process.exit(1);
    }
    
    console.log('✅ Found user:', user.email, 'Name:', user.name);

    // Generate reset token
    console.log('\n3. Generating reset token...');
    const resetToken = jwt.sign(
      { id: user._id, type: 'password_reset' },
      process.env.JWT_SECRET,
      { expiresIn: '1h' }
    );
    console.log('✅ Reset token generated:', resetToken.substring(0, 20) + '...');

    // Save reset token to user
    console.log('\n4. Saving reset token to user...');
    user.passwordResetToken = resetToken;
    user.passwordResetExpires = new Date(Date.now() + 3600000); // 1 hour
    await user.save();
    console.log('✅ Reset token saved to database');

    // Send reset email
    console.log('\n5. Sending password reset email...');
    const resetUrl = `${process.env.FRONTEND_URL || 'http://localhost:3001'}/admin/reset-password?token=${resetToken}`;
    
    try {
      const result = await sendPasswordResetEmail(user.email, resetToken, resetUrl);
      console.log('✅ Email sent successfully:', result);
    } catch (emailError) {
      console.error('❌ Email send error:', emailError.message);
      throw emailError;
    }

    console.log('\n✅ FORGOT PASSWORD TEST COMPLETED SUCCESSFULLY');
    process.exit(0);
  } catch (error) {
    console.error('\n❌ Error:', error.message);
    console.error('Stack:', error.stack);
    process.exit(1);
  } finally {
    if (mongoose.connection.readyState === 1) {
      await mongoose.disconnect();
    }
  }
}

testForgotPassword();
