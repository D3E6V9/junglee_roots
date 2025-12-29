const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const User = require('../models/mongodb/User');
require('dotenv').config();

// Accept email and password via CLI args or env vars
const args = require('minimist')(process.argv.slice(2));
const email = args.email || process.env.ADMIN_EMAIL || args.e;
const password = args.password || process.env.ADMIN_PASSWORD || args.p;
const mongoUri = process.env.MONGODB_URI || process.env.MONGO_URI || args.mongo || 'mongodb://localhost:27017/bonsai';
const force = !!args.force; // if true, will demote other admins

async function createAdmin() {
  if (!email || !password) {
    console.error('Usage: node create-admin.js --email admin@bonsai.com --password YourPass123 [--mongo <uri>] [--force]');
    process.exit(1);
  }

  try {
    console.log('Connecting to MongoDB...');
    await mongoose.connect(mongoUri, { useNewUrlParser: true, useUnifiedTopology: true });

    // Hash provided password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Create or update the requested admin account
    const admin = await User.findOneAndUpdate(
      { email },
      {
        email,
        password: hashedPassword,
        role: 'admin',
        name: 'Admin',
        username: email.split('@')[0],
        isAdmin: true
      },
      { upsert: true, new: true }
    );

    console.log('Admin user created/updated successfully:', { id: admin._id, email: admin.email });

    if (force) {
      // Demote other admin users (except the one just created) to prevent multiple admins
      const res = await User.updateMany({ role: 'admin', email: { $ne: email } }, { $set: { role: 'user', isAdmin: false } });
      console.log(`Demoted ${res.modifiedCount || res.nModified || 0} other admin(s).`);
    }

    console.log('\nCREDENTIALS:\nEmail:', email, '\nPassword:', password);
    console.log('\nIMPORTANT: Do NOT commit these credentials to source control.');

    // Close DB connection
    await mongoose.disconnect();
    process.exit(0);
  } catch (error) {
    console.error('Error creating admin:', error);
    try { await mongoose.disconnect(); } catch(e){}
    process.exit(1);
  }
}

createAdmin();
