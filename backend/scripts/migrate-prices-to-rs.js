#!/usr/bin/env node

require('dotenv').config();
const mongoose = require('mongoose');
const Product = require('../models/mongodb/Product');

const MONGODB_URI = process.env.MONGODB_URI;

async function normalizePriceValue(val) {
  if (val == null) return null;
  if (typeof val === 'number') return val;
  if (typeof val === 'string') {
    const cleaned = val.replace(/[^0-9.\-]/g, '');
    const num = Number(cleaned);
    return Number.isNaN(num) ? null : num;
  }
  return null;
}

async function run() {
  if (!MONGODB_URI) {
    console.error('MONGODB_URI is not set in environment. Aborting.');
    process.exit(1);
  }

  const apply = process.argv.includes('--apply') || process.env.APPLY_MIGRATION === '1';

  await mongoose.connect(MONGODB_URI, { useNewUrlParser: true, useUnifiedTopology: true });
  console.log('Connected to MongoDB');

  const products = await Product.find({}).lean();
  console.log(`Found ${products.length} products to inspect`);

  let toUpdate = [];
  for (const p of products) {
    const updates = {};
    // price
    const normalized = await normalizePriceValue(p.price);
    if (typeof p.price === 'string' && p.price.includes('$')) {
      if (normalized != null) {
        updates.price = normalized;
        if (!p.originalPrice) updates.originalPrice = p.price;
        updates._meta_price_original = p.price; // keep a raw backup
      }
    }

    // sizeOptions prices
    if (Array.isArray(p.sizeOptions)) {
      const newSizeOptions = p.sizeOptions.map(opt => {
        if (opt && typeof opt.price === 'string' && opt.price.includes('$')) {
          const norm = (opt.price || '').replace(/[^0-9.\-]/g, '');
          const num = Number(norm);
          if (!Number.isNaN(num)) {
            return Object.assign({}, opt, { price: num });
          }
        }
        return opt;
      });
      // detect change
      if (JSON.stringify(newSizeOptions) !== JSON.stringify(p.sizeOptions)) updates.sizeOptions = newSizeOptions;
    }

    if (Object.keys(updates).length > 0) {
      toUpdate.push({ id: p._id, updates });
    }
  }

  console.log(`Identified ${toUpdate.length} product(s) with dollar-sign prices`);
  if (toUpdate.length === 0) {
    await mongoose.disconnect();
    process.exit(0);
  }

  if (!apply) {
    console.log('Dry-run mode. To apply changes run with `--apply` or set APPLY_MIGRATION=1 in env.');
    toUpdate.forEach(u => console.log(`Would update product ${u.id}:`, u.updates));
    await mongoose.disconnect();
    process.exit(0);
  }

  // Apply updates
  for (const u of toUpdate) {
    try {
      await Product.updateOne({ _id: u.id }, { $set: u.updates });
      console.log(`Updated product ${u.id}`);
    } catch (err) {
      console.error(`Failed to update product ${u.id}:`, err.message);
    }
  }

  await mongoose.disconnect();
  console.log('Migration complete. Please review product documents for correctness.');
  process.exit(0);
}

run().catch(err => {
  console.error('Migration error:', err.message || err);
  process.exit(1);
});
