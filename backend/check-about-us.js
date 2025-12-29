/**
 * Check About Us Data in Database
 */

const mongoose = require('mongoose');
const AboutUs = require('./models/mongodb/AboutUs');

require('dotenv').config();

async function checkAboutUs() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB\n');

    const aboutUs = await AboutUs.findOne({});
    
    if (aboutUs) {
      console.log('📋 About Us Data Found:');
      console.log(JSON.stringify(aboutUs, null, 2));
    } else {
      console.log('⚠️  No About Us data found in database');
      console.log('Creating sample About Us data...\n');

      const sampleAboutUs = new AboutUs({
        heroSection: {
          title: 'Junglee Studio',
          subtitle: 'Cultivating Tranquility, One Tree at a Time'
        },
        missionVision: {
          mission: {
            title: 'Our Mission',
            content: 'To bring the art and tranquility of bonsai cultivation into homes across the globe, promoting mindfulness, patience, and appreciation for nature.'
          },
          vision: {
            title: 'Our Vision',
            content: 'To become the leading destination for authentic, premium bonsai plants and to inspire a generation of bonsai enthusiasts who value both artistry and environmental stewardship.'
          }
        },
        values: [
          {
            title: 'Craftsmanship',
            description: 'Every plant is meticulously curated and cared for to ensure superior quality',
            icon: 'Award'
          },
          {
            title: 'Sustainability',
            description: 'We practice eco-friendly methods and promote responsible plant ownership',
            icon: 'Sprout'
          },
          {
            title: 'Community',
            description: 'We foster a vibrant community of bonsai lovers and provide educational resources',
            icon: 'Users'
          },
          {
            title: 'Passion',
            description: 'Our deep love for bonsai and nature drives every decision we make',
            icon: 'Heart'
          }
        ],
        teamMembers: [
          {
            name: 'Rohit Kumar',
            role: 'Founder & CEO',
            bio: 'A passionate bonsai enthusiast with 15 years of experience in plant cultivation and business.'
          },
          {
            name: 'Priya Singh',
            role: 'Head of Operations',
            bio: 'Ensures every plant meets our quality standards before reaching customers.'
          },
          {
            name: 'Arjun Patel',
            role: 'Customer Care Lead',
            bio: 'Dedicated to providing exceptional support and care guidance to our community.'
          }
        ],
        stats: [
          { number: '5000+', label: 'Happy Customers' },
          { number: '150+', label: 'Plant Varieties' },
          { number: '10+', label: 'Years of Experience' }
        ],
        contactInfo: {
          email: 'hello@jungleestudio.com',
          phone: '+91-800-BONSAI',
          address: 'Bangalore, India'
        }
      });

      const saved = await sampleAboutUs.save();
      console.log('✅ Sample About Us data created!');
      console.log(JSON.stringify(saved, null, 2));
    }

    await mongoose.disconnect();
    console.log('\n✅ Disconnected from MongoDB');
  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  }
}

checkAboutUs();
