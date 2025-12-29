/**
 * Update Company Name to Junglee
 */

const mongoose = require('mongoose');
const AboutUs = require('./models/mongodb/AboutUs');

require('dotenv').config();

async function updateCompanyName() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB\n');

    const aboutUs = await AboutUs.findOneAndUpdate(
      {},
      {
        $set: {
          'heroSection.title': 'Junglee'
        }
      },
      { new: true }
    );

    if (aboutUs) {
      console.log('✅ Company name updated to "Junglee"');
      console.log(`\nUpdated Company Info:`);
      console.log(`Company Name: ${aboutUs.heroSection?.title}`);
      console.log(`Subtitle: ${aboutUs.heroSection?.subtitle}`);
    } else {
      console.log('⚠️  No About Us data found to update');
    }

    await mongoose.disconnect();
  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  }
}

updateCompanyName();
