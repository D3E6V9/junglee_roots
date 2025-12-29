/**
 * Check Company Name and Founder Info
 */

const mongoose = require('mongoose');
const AboutUs = require('./models/mongodb/AboutUs');

require('dotenv').config();

async function checkCompanyInfo() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB\n');

    const aboutUs = await AboutUs.findOne({});
    
    if (aboutUs) {
      console.log('📋 Company Information:');
      console.log(`Company Name: ${aboutUs.heroSection?.title || 'Not set'}`);
      console.log(`Subtitle: ${aboutUs.heroSection?.subtitle || 'Not set'}`);
      console.log(`\n📝 Mission: ${aboutUs.missionVision?.mission?.content || 'Not set'}`);
      console.log(`\n🎯 Vision: ${aboutUs.missionVision?.vision?.content || 'Not set'}`);
      
      console.log(`\n👥 Team Members (Founders):`);
      if (aboutUs.teamMembers && aboutUs.teamMembers.length > 0) {
        aboutUs.teamMembers.forEach((member, i) => {
          console.log(`\n${i + 1}. ${member.name}`);
          console.log(`   Role: ${member.role}`);
          console.log(`   Bio: ${member.bio}`);
        });
      } else {
        console.log('No team members found');
      }

      console.log(`\n📞 Contact Info:`);
      console.log(`Email: ${aboutUs.contactInfo?.email || 'Not set'}`);
      console.log(`Phone: ${aboutUs.contactInfo?.phone || 'Not set'}`);
      console.log(`Address: ${aboutUs.contactInfo?.address || 'Not set'}`);
    } else {
      console.log('⚠️  No About Us data found');
    }

    await mongoose.disconnect();
  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  }
}

checkCompanyInfo();
