#!/usr/bin/env node
/**
 * Direct MongoDB Update Test
 * Updates an existing product with promotional notification
 */

const mongoose = require('mongoose');

// Product Schema
const productSchema = new mongoose.Schema({
  name: String,
  notification: {
    message: String,
    type: String,
    active: Boolean,
    createdAt: Date
  }
}, { strict: false });

const Product = mongoose.model('Product', productSchema);

async function updateProductWithNotification() {
  try {
    console.log('\n' + '='.repeat(70));
    console.log('DIRECT DATABASE UPDATE: Add Promotional Notification');
    console.log('='.repeat(70) + '\n');

    // Connect to MongoDB
    console.log('Connecting to MongoDB...');
    await mongoose.connect('mongodb://localhost:27017/bonsai_store', {
      useNewUrlParser: true,
      useUnifiedTopology: true
    });
    console.log('✓ Connected to MongoDB\n');

    // Find first product
    console.log('Finding first product...');
    const product = await Product.findOne().exec();
    
    if (!product) {
      console.error('✗ No products found');
      process.exit(1);
    }

    console.log(`✓ Found product: "${product.name}"`);
    console.log(`  ID: ${product._id}`);
    console.log(`  Current notification: ${product.notification?.active ? 'ACTIVE' : 'INACTIVE'}\n`);

    // Update with notification
    console.log('Adding promotional notification...');
    const updateResult = await Product.updateOne(
      { _id: product._id },
      {
        $set: {
          'notification': {
            message: '🎉 EXCLUSIVE: 40% OFF + FREE Ceramic Planter with every bonsai purchase!',
            type: 'offer',
            active: true,
            createdAt: new Date()
          }
        }
      }
    );

    console.log(`✓ Product updated successfully`);
    console.log(`  Matched: ${updateResult.matchedCount}`);
    console.log(`  Modified: ${updateResult.modifiedCount}\n`);

    // Verify the update
    console.log('Verifying notification was saved...');
    const updatedProduct = await Product.findById(product._id).exec();
    
    if (updatedProduct.notification?.active) {
      console.log(`✓ Notification verified in database`);
      console.log(`  Type: ${updatedProduct.notification.type}`);
      console.log(`  Message: "${updatedProduct.notification.message}"`);
      console.log(`  Active: ${updatedProduct.notification.active}\n`);
    } else {
      console.error('✗ Notification not found');
      process.exit(1);
    }

    // Add notification to another product
    console.log('Adding notification to second product...');
    const secondProduct = await Product.findOne({ _id: { $ne: product._id } }).exec();
    
    if (secondProduct) {
      await Product.updateOne(
        { _id: secondProduct._id },
        {
          $set: {
            'notification': {
              message: '🏷️ SUMMER SALE: Up to 50% discount on selected premium plants!',
              type: 'discount',
              active: true,
              createdAt: new Date()
            }
          }
        }
      );
      console.log(`✓ Second product updated: "${secondProduct.name}"\n`);
    }

    // Fetch and display all products with notifications
    console.log('Fetching all products with active notifications...');
    const productsWithNotifications = await Product.find({
      'notification.active': true
    }).exec();

    console.log(`✓ Found ${productsWithNotifications.length} products with active notifications\n`);
    
    productsWithNotifications.forEach((p, idx) => {
      console.log(`${idx + 1}. "${p.name}"`);
      console.log(`   Type: ${p.notification.type}`);
      console.log(`   Message: "${p.notification.message}"`);
      console.log(`   Active: ${p.notification.active}\n`);
    });

    console.log('='.repeat(70));
    console.log('✓ DATABASE UPDATE COMPLETE');
    console.log('='.repeat(70));
    console.log('\nBadge will now appear on your website:');
    console.log('• Location: Above the chat widget (💬 button)');
    console.log('• Shows product name, price, and promotional message');
    console.log('• Color-coded by notification type');
    console.log('• Auto-refreshes every 30 seconds');
    console.log('• Responsive on mobile and desktop');
    console.log('\nVisit http://localhost:3000 to see the promotional badge!');

    await mongoose.disconnect();
    process.exit(0);

  } catch (error) {
    console.error('\n✗ Error:', error.message);
    await mongoose.disconnect();
    process.exit(1);
  }
}

updateProductWithNotification();
