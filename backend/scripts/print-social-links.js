require('dotenv').config();
const mongoose = require('mongoose');
const SocialLinks = require('../models/mongodb/SocialLinks');

async function main() {
  try {
    const uri = process.env.MONGODB_URI;
    if (!uri) {
      console.error('MONGODB_URI not set in .env');
      process.exit(1);
    }
    await mongoose.connect(uri, { useNewUrlParser: true, useUnifiedTopology: true });
    console.log('Connected to MongoDB');
    const links = await SocialLinks.getLinks();
    console.log('SocialLinks document:');
    console.log(JSON.stringify(links, null, 2));
    await mongoose.disconnect();
  } catch (err) {
    console.error('Error:', err);
    process.exit(1);
  }
}

main();