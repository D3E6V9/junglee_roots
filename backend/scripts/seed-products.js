#!/usr/bin/env node

require('dotenv').config();
const mongoose = require('mongoose');
const Product = require('../models/mongodb/Product');
const Promotion = require('../models/mongodb/Promotion');

const MONGODB_URI = process.env.MONGODB_URI;

// Sample products
const sampleProducts = [
  {
    name: 'Japanese Maple Bonsai',
    description: 'Beautiful red-leafed Japanese Maple, perfect for beginners. Requires moderate care and indirect sunlight.',
    price: 45.99,
    originalPrice: 59.99,
    stock: 12,
    category: 'Deciduous',
    status: 'active',
    featured: true,
    newArrival: true,
    badges: ['Beginner Friendly', 'Indoor/Outdoor'],
    plantSize: 25,
    careInstructions: 'Water when soil is dry. Keep in indirect sunlight. Fertilize monthly during growing season.',
    sizeOptions: [
      { size: 'Small (20cm)', price: 35.99, onSale: false },
      { size: 'Medium (25cm)', price: 45.99, onSale: false },
      { size: 'Large (35cm)', price: 65.99, onSale: false }
    ],
    images: []
  },
  {
    name: 'Ficus Retusa Indoor Bonsai',
    description: 'Tropical ficus with glossy leaves. Excellent for indoor environments and very forgiving of neglect.',
    price: 38.50,
    originalPrice: null,
    stock: 18,
    category: 'Tropical',
    status: 'active',
    featured: true,
    newArrival: false,
    badges: ['Low Maintenance', 'Indoor', 'Pet Friendly'],
    plantSize: 20,
    careInstructions: 'Prefers bright indirect light. Water moderately. Keep away from cold drafts.',
    images: []
  },
  {
    name: 'Juniper Bonsai Tree',
    description: 'Classic outdoor juniper bonsai with fine foliage. Traditional choice for bonsai enthusiasts.',
    price: 72.00,
    originalPrice: 89.99,
    stock: 8,
    category: 'Conifer',
    status: 'active',
    featured: false,
    newArrival: false,
    badges: ['Outdoor', 'Intermediate', 'Popular'],
    plantSize: 35,
    careInstructions: 'Requires full sun and regular pruning. Water daily during growing season.',
    images: []
  },
  {
    name: 'Dwarf Schefflera Bonsai',
    description: 'Tropical dwarf variety with attractive umbrella-like foliage. Perfect for indoor cultivation.',
    price: 32.99,
    originalPrice: null,
    stock: 25,
    category: 'Tropical',
    status: 'active',
    featured: false,
    newArrival: true,
    badges: ['Beginner Friendly', 'Indoor', 'Low Maintenance'],
    plantSize: 15,
    careInstructions: 'Bright indirect light. Water when topsoil is dry. Tolerates some neglect.',
    images: []
  },
  {
    name: 'Chinese Elm Bonsai',
    description: 'Popular semi-indoor bonsai with small delicate leaves. Great for intermediate growers.',
    price: 55.50,
    originalPrice: 69.99,
    stock: 14,
    category: 'Deciduous',
    status: 'active',
    featured: false,
    newArrival: false,
    badges: ['Intermediate', 'Indoor/Outdoor', 'Easy Pruning'],
    plantSize: 30,
    careInstructions: 'Prefers bright light. Water regularly but not overly wet. Prune to maintain shape.',
    images: []
  },
  {
    name: 'Azalea Bonsai',
    description: 'Flowering bonsai with vibrant blooms in spring. Requires specific care but rewarding.',
    price: 62.00,
    originalPrice: null,
    stock: 6,
    category: 'Flowering',
    status: 'active',
    featured: false,
    newArrival: true,
    badges: ['Flowering', 'Outdoor', 'Spring Blooms'],
    plantSize: 28,
    careInstructions: 'Acidic soil required. Keep moist but not waterlogged. Prune after flowering.',
    images: []
  },
  {
    name: 'Boxwood Bonsai',
    description: 'Hardy evergreen with dense foliage. Excellent for formal styles and formal training.',
    price: 44.99,
    originalPrice: null,
    stock: 20,
    category: 'Evergreen',
    status: 'active',
    featured: false,
    newArrival: false,
    badges: ['Evergreen', 'Outdoor', 'Formal Style'],
    plantSize: 22,
    careInstructions: 'Full sun to partial shade. Water moderately. Very responsive to pruning.',
    images: []
  },
  {
    name: 'Ginkgo Bonsai',
    description: 'Ancient species with unique fan-shaped leaves. Turns golden yellow in autumn.',
    price: 85.00,
    originalPrice: 99.99,
    stock: 4,
    category: 'Deciduous',
    status: 'active',
    featured: false,
    newArrival: false,
    badges: ['Seasonal', 'Outdoor', 'Premium'],
    plantSize: 40,
    careInstructions: 'Full sun. Hardy and tolerant. Water regularly. Beautiful fall foliage.',
    images: []
  }
];

// Sample promotions
const samplePromotions = [
  {
    code: 'BONSAI10',
    name: 'Sitewide 10% Off',
    discount: 10,
    description: '10% off on all purchases',
    active: true,
    expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) // 30 days from now
  },
  {
    code: 'SPRING20',
    name: 'Spring Collection 20% Off',
    discount: 20,
    description: '20% off on spring collection',
    active: true,
    expiresAt: new Date(Date.now() + 45 * 24 * 60 * 60 * 1000) // 45 days from now
  },
  {
    code: 'FREESHIP50',
    name: 'Free Shipping Over Rs. 50',
    discount: 0,
    description: 'Free shipping on orders over Rs. 50',
    active: true,
    expiresAt: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000) // 60 days from now
  }
];

async function seedDatabase() {
  try {
    await mongoose.connect(MONGODB_URI);
    console.log('✓ Connected to MongoDB');

    // Count existing products
    const existingProductCount = await Product.countDocuments();
    console.log(`📊 Existing products: ${existingProductCount}`);

    if (existingProductCount === 0) {
      // Insert sample products
      const insertedProducts = await Product.insertMany(sampleProducts);
      console.log(`✓ Seeded ${insertedProducts.length} products`);
    } else {
      console.log('ℹ Products already exist. Skipping product seed.');
    }

    // Count existing promotions
    const existingPromoCount = await Promotion.countDocuments();
    console.log(`📊 Existing promotions: ${existingPromoCount}`);

    if (existingPromoCount === 0) {
      // Insert sample promotions
      const insertedPromos = await Promotion.insertMany(samplePromotions);
      console.log(`✓ Seeded ${insertedPromos.length} promotions`);
    } else {
      console.log('ℹ Promotions already exist. Skipping promotion seed.');
    }

    console.log('\n✅ Database seeding complete!');
    console.log(`📈 Total products now: ${await Product.countDocuments()}`);
    console.log(`📈 Total promotions now: ${await Promotion.countDocuments()}`);

    await mongoose.disconnect();
    process.exit(0);
  } catch (error) {
    console.error('❌ Error seeding database:', error.message);
    await mongoose.disconnect();
    process.exit(1);
  }
}

seedDatabase();
