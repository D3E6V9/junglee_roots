// Quick test to check what's in the database
const mongoose = require('mongoose');
require('dotenv').config();

const Product = require('./models/mongodb/Product');

async function testProducts() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to MongoDB');

    // Find the "Test" product
    const testProduct = await Product.findOne({ name: 'Test' });
    
    if (testProduct) {
      console.log('\n=== TEST PRODUCT FOUND ===');
      console.log('Name:', testProduct.name);
      console.log('Image URL:', testProduct.image_url);
      console.log('Images Array:', testProduct.images);
      console.log('Images Length:', testProduct.images?.length);
      console.log('Full Product:', JSON.stringify(testProduct.toObject(), null, 2));
    } else {
      console.log('Test product not found');
    }

    // Also check all products
    const allProducts = await Product.find().limit(5);
    console.log('\n=== ALL PRODUCTS (first 5) ===');
    allProducts.forEach(p => {
      console.log(`- ${p.name}: images=${p.images?.length || 0}, image_url=${p.image_url ? 'yes' : 'no'}`);
    });

    await mongoose.disconnect();
  } catch (error) {
    console.error('Error:', error);
  }
}

testProducts();
