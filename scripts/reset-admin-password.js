#!/usr/bin/env node
/**
 * Local admin password reset script.
 * Usage:
 *   node scripts/reset-admin-password.js --email admin@bonsai.com --password NewPass123
 * Options:
 *   --mongo   Optional MongoDB connection string (overrides MONGO_URI env)
 *   --yes     Skip interactive confirmation
 *   --allow-production  Allow running in production (by default prevented)
 */

const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const fs = require('fs');
const path = require('path');

// Simple arg parse
const args = require('minimist')(process.argv.slice(2));
const email = args.email || args.e;
const newPassword = args.password || args.pw || args.p;
const mongoUri = args.mongo || process.env.MONGO_URI || process.env.MONGO_URL;
const skipConfirm = !!args.yes;
const allowProd = !!args['allow-production'];

if (!email || !newPassword) {
  console.error('Error: --email and --password are required');
  process.exit(1);
}

if (!mongoUri) {
  console.error('Error: MongoDB connection string not provided. Set MONGO_URI env or pass --mongo');
  process.exit(1);
}

if (process.env.NODE_ENV === 'production' && !allowProd) {
  console.error('Refusing to run in production without --allow-production');
  process.exit(1);
}

const confirmAndRun = async () => {
  if (!skipConfirm) {
    const rl = require('readline').createInterface({ input: process.stdin, output: process.stdout });
    const answer = await new Promise(resolve => rl.question(`This will set password for admin ${email}. Type YES to continue: `, a => { rl.close(); resolve(a); }));
    if (answer.trim() !== 'YES') {
      console.log('Aborted by user');
      process.exit(0);
    }
  }

  try {
    await mongoose.connect(mongoUri, { useNewUrlParser: true, useUnifiedTopology: true });
    console.log('Connected to MongoDB');

    // Load User model from project
    const userPath = path.join(__dirname, '..', 'backend', 'models', 'mongodb', 'User.js');
    if (!fs.existsSync(userPath)) {
      console.error('User model not found at', userPath);
      process.exit(1);
    }

    const User = require(userPath);

    const user = await User.findOne({ email });
    if (!user) {
      console.error('No user found with email', email);
      process.exit(1);
    }

    // Hash new password
    const salt = await bcrypt.genSalt(10);
    const hashed = await bcrypt.hash(newPassword, salt);

    user.password = hashed;
    user.passwordResetToken = null;
    user.passwordResetExpires = null;
    await user.save();

    console.log(`Password updated for ${email}`);
    process.exit(0);
  } catch (err) {
    console.error('Error:', err.message || err);
    process.exit(1);
  }
};

confirmAndRun();
