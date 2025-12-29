/**
 * Set Admin Password Script
 * 
 * This script allows you to securely set a strong admin password before going live.
 * 
 * Usage: node scripts/set-admin-password.js <email> <new-password>
 * Example: node scripts/set-admin-password.js admin@example.com "MyStr0ng!Pass123"
 */

const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const readline = require('readline');
require('dotenv').config();

const User = require('../models/mongodb/User');

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

function validatePassword(password) {
  const errors = [];
  
  if (password.length < 12) {
    errors.push('❌ Password must be at least 12 characters long');
  }
  if (!/[A-Z]/.test(password)) {
    errors.push('❌ Password must contain at least one uppercase letter');
  }
  if (!/[a-z]/.test(password)) {
    errors.push('❌ Password must contain at least one lowercase letter');
  }
  if (!/[0-9]/.test(password)) {
    errors.push('❌ Password must contain at least one number');
  }
  if (!/[!@#$%^&*(),.?":{}|<>]/.test(password)) {
    errors.push('❌ Password must contain at least one special character (!@#$%^&*...)');
  }
  
  return errors;
}

async function setAdminPassword() {
  try {
    console.log('\n🔐 Admin Password Reset Tool');
    console.log('=' .repeat(50));
    
    // Connect to MongoDB
    console.log('\n📦 Connecting to MongoDB...');
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB\n');
    
    // Get email from command line or prompt
    let email = process.argv[2];
    if (!email) {
      email = await new Promise(resolve => {
        rl.question('📧 Enter admin email: ', resolve);
      });
    }
    
    // Get password from command line or prompt
    let password = process.argv[3];
    if (!password) {
      password = await new Promise(resolve => {
        rl.question('🔑 Enter new password: ', resolve);
      });
    }
    
    // Validate password strength
    const validationErrors = validatePassword(password);
    if (validationErrors.length > 0) {
      console.log('\n❌ Password does not meet security requirements:\n');
      validationErrors.forEach(error => console.log('  ' + error));
      console.log('\n✅ Password Requirements for Production:');
      console.log('  • Minimum 12 characters');
      console.log('  • At least one UPPERCASE letter');
      console.log('  • At least one lowercase letter');
      console.log('  • At least one number (0-9)');
      console.log('  • At least one special character (!@#$%^&*...)\n');
      process.exit(1);
    }
    
    console.log('✅ Password meets security requirements\n');
    
    // Find user
    const user = await User.findOne({ email });
    if (!user) {
      console.log(`❌ No admin found with email: ${email}`);
      console.log('\n📌 Create the admin first using the setup endpoint or create-admin command\n');
      process.exit(1);
    }
    
    if (user.role !== 'admin') {
      console.log(`❌ User ${email} is not an admin\n`);
      process.exit(1);
    }
    
    // Hash and update password
    console.log('🔄 Hashing password...');
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);
    
    user.password = hashedPassword;
    user.passwordResetToken = null;
    user.passwordResetExpires = null;
    await user.save();
    
    console.log('\n✅ Password updated successfully!\n');
    console.log('📋 Admin Details:');
    console.log(`   Email: ${user.email}`);
    console.log(`   Name: ${user.name}`);
    console.log(`   Role: ${user.role}`);
    console.log(`   Updated: ${new Date().toLocaleString()}\n`);
    
    console.log('⚠️  Security Reminders:');
    console.log('  1. Store this password securely (password manager recommended)');
    console.log('  2. Never commit this password to git or version control');
    console.log('  3. Share via secure channel only (Signal, 1Password, etc)');
    console.log('  4. Change password after first login using the "Change Password" feature\n');
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  } finally {
    rl.close();
    await mongoose.disconnect();
  }
}

setAdminPassword();
