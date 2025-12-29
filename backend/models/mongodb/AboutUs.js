const mongoose = require('mongoose');

// Team member schema
const teamMemberSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },
  role: {
    type: String,
    required: true,
    trim: true
  },
  bio: {
    type: String,
    required: true
  },
  image: {
    url: {
      type: String,
      required: true
    },
    cloudinaryPublicId: String,
    uploadedAt: {
      type: Date,
      default: Date.now
    }
  },
  order: {
    type: Number,
    default: 0
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

// Values schema
const valueSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    trim: true
  },
  description: {
    type: String,
    required: true
  },
  icon: {
    type: String,
    enum: ['Heart', 'Sprout', 'Award', 'Users'],
    required: true
  },
  order: {
    type: Number,
    default: 0
  }
});

// Stats schema
const statSchema = new mongoose.Schema({
  number: {
    type: String,
    required: true
  },
  label: {
    type: String,
    required: true,
    trim: true
  },
  order: {
    type: Number,
    default: 0
  }
});

// Contact info schema
const contactInfoSchema = new mongoose.Schema({
  email: {
    type: String,
    required: true,
    lowercase: true,
    trim: true
  },
  phone: {
    type: String,
    required: true,
    trim: true
  },
  address: {
    type: String,
    required: true,
    trim: true
  }
});

// Mission & Vision schema
const missionVisionSchema = new mongoose.Schema({
  mission: {
    title: {
      type: String,
      default: 'Our Mission'
    },
    content: {
      type: String,
      required: true
    }
  },
  vision: {
    title: {
      type: String,
      default: 'Our Vision'
    },
    content: {
      type: String,
      required: true
    }
  }
});

// Main AboutUs Schema
const aboutUsSchema = new mongoose.Schema({
  // Hero section
  heroSection: {
    title: {
      type: String,
      default: 'Junglee Studio'
    },
    subtitle: {
      type: String,
      default: 'Cultivating Tranquility, One Tree at a Time'
    },
    heroImage: {
      url: String,
      cloudinaryPublicId: String
    }
  },

  // Mission and Vision
  missionVision: missionVisionSchema,

  // Core values
  values: [valueSchema],

  // Team members
  teamMembers: [teamMemberSchema],

  // Statistics
  stats: [statSchema],

  // Contact information
  contactInfo: contactInfoSchema,

  // CTA Section
  ctaSection: {
    heading: {
      type: String,
      default: 'Begin Your Bonsai Journey'
    },
    description: {
      type: String,
      default: 'Join thousands of enthusiasts who\'ve discovered peace and artistry through our curated collection'
    },
    primaryButtonText: {
      type: String,
      default: 'Shop Collection'
    },
    secondaryButtonText: {
      type: String,
      default: 'Book Consultation'
    }
  },

  // Footer
  footer: {
    copyrightText: {
      type: String,
      default: '© 2024 Junglee Studio. Crafted with patience and love.'
    }
  },

  // Metadata
  status: {
    type: String,
    enum: ['draft', 'published'],
    default: 'published'
  },
  lastModifiedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  lastModifiedAt: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

// Create or update single document pattern - ensure only one AboutUs document exists
aboutUsSchema.statics.getInstance = async function() {
  let instance = await this.findOne();
  
  if (!instance) {
    // Create default instance
    instance = await this.create({
      missionVision: {
        mission: {
          content: 'To bring the ancient Japanese art of bonsai into modern homes, fostering mindfulness, patience, and a deeper connection with nature through living art that transcends generations.'
        },
        vision: {
          content: 'To become the world\'s most trusted bonsai studio, recognized for exceptional craftsmanship, sustainable practices, and inspiring a global community of artists and nature lovers.'
        }
      },
      values: [
        { title: 'Passion', description: 'Deep love for the ancient art of bonsai cultivation', icon: 'Heart', order: 0 },
        { title: 'Sustainability', description: 'Eco-friendly practices and organic growth methods', icon: 'Sprout', order: 1 },
        { title: 'Excellence', description: 'Uncompromising quality in every miniature masterpiece', icon: 'Award', order: 2 },
        { title: 'Community', description: 'Building a global family of bonsai enthusiasts', icon: 'Users', order: 3 }
      ],
      teamMembers: [],
      stats: [
        { number: '15K+', label: 'Trees Cultivated', order: 0 },
        { number: '40+', label: 'Years Experience', order: 1 },
        { number: '8K+', label: 'Happy Customers', order: 2 },
        { number: '25+', label: 'Awards Won', order: 3 }
      ],
      contactInfo: {
        email: 'hello@zenbonsai.com',
        phone: '+1 (555) 123-4567',
        address: 'Kyoto Gardens, CA'
      }
    });
  }
  
  return instance;
};

const AboutUs = mongoose.model('AboutUs', aboutUsSchema);

module.exports = AboutUs;
