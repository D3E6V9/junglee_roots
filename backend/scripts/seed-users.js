const mongoose = require('mongoose');
require('dotenv').config({ path: require('path').resolve(__dirname, '..', '..', '.env') });
const connectMongoDB = require('../config/mongodb');
const User = require('../models/mongodb/User');
const bcrypt = require('bcryptjs');

async function seed() {
  try {
    await connectMongoDB();

    // Remove any existing test users with these emails to keep idempotent
    const emails = ['admin@zenbonsai.test', 'alice@zenbonsai.test', 'bob@zenbonsai.test'];
    await User.deleteMany({ email: { $in: emails } });

    const salt = await bcrypt.genSalt(10);
    const adminPassword = await bcrypt.hash('AdminPass123!', salt);
    const userPassword = await bcrypt.hash('Customer123!', salt);

    const admin = new User({
      email: 'admin@zenbonsai.test',
      password: adminPassword,
      name: 'Admin User',
      role: 'admin',
      profilePhoto: '',
      active: true
    });

    const alice = new User({
      email: 'alice@zenbonsai.test',
      password: userPassword,
      name: 'Alice Green',
      phone: '555-0100',
      address: '123 Bonsai Lane',
      role: 'user'
    });

    const bob = new User({
      email: 'bob@zenbonsai.test',
      password: userPassword,
      name: 'Bob Moss',
      phone: '555-0101',
      address: '456 Leaf St',
      role: 'user'
    });

    const saved = await Promise.all([admin.save(), alice.save(), bob.save()]);

    console.log('Seed complete. Created users:');
    saved.forEach(u => console.log(`- ${u.email} (${u.role}) _id=${u._id}`));

    // Close mongoose connection
    await mongoose.connection.close();
    process.exit(0);
  } catch (err) {
    console.error('Seeding error:', err);
    try { await mongoose.connection.close(); } catch(e){}
    process.exit(1);
  }
}

seed();
