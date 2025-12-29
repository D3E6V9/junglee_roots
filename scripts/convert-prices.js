#!/usr/bin/env node
const { MongoClient } = require('mongodb');

/**
 * Migration script to convert price-like string fields to Numbers in MongoDB.
 *
 * Usage:
 *  - Dry run (no writes): `node scripts/convert-prices.js --dry`
 *  - Real run (writes): `MONGO_URI="..." node scripts/convert-prices.js`
 *
 * The script expects `MONGO_URI` in the environment, otherwise it will
 * attempt to connect to mongodb://localhost:27017 and use the database
 * name from the URI or `bonsai` by default.
 */

const argv = process.argv.slice(2);
const DRY = argv.includes('--dry') || argv.includes('-n');

const MONGO_URI = process.env.MONGO_URI || process.env.MONGO_URL || 'mongodb://localhost:27017/bonsai';

function cleanToNumber(val) {
  if (val == null) return null;
  if (typeof val === 'number') return val;
  const s = String(val);
  // Remove any non-digit, non-dot, non-negative sign characters
  const cleaned = s.replace(/[^0-9.\-]/g, '');
  if (cleaned === '' || cleaned === '.' || cleaned === '-' || cleaned === '-.' ) return null;
  const n = Number(cleaned);
  if (Number.isNaN(n)) return null;
  return n;
}

async function convertProducts(db) {
  const products = db.collection('products');
  const cursor = products.find({
    $or: [
      { price: { $type: 'string' } },
      { originalPrice: { $type: 'string' } },
      { 'sizeOptions.price': { $type: 'string' } }
    ]
  });

  let updated = 0;
  const samples = [];

  while (await cursor.hasNext()) {
    const doc = await cursor.next();
    const updates = {};

    const p = cleanToNumber(doc.price);
    if (p != null && typeof doc.price !== 'number') updates.price = p;

    const op = cleanToNumber(doc.originalPrice);
    if (op != null && typeof doc.originalPrice !== 'number') updates.originalPrice = op;

    if (Array.isArray(doc.sizeOptions) && doc.sizeOptions.length > 0) {
      const newSizeOptions = doc.sizeOptions.map(so => {
        const newSo = { ...so };
        if (so && so.price != null && typeof so.price !== 'number') {
          const v = cleanToNumber(so.price);
          if (v != null) newSo.price = v;
        }
        return newSo;
      });
      // Compare stringified to detect any change
      if (JSON.stringify(newSizeOptions) !== JSON.stringify(doc.sizeOptions)) {
        updates.sizeOptions = newSizeOptions;
      }
    }

    if (Object.keys(updates).length > 0) {
      samples.push({ _id: doc._id, updates });
      if (!DRY) {
        await products.updateOne({ _id: doc._id }, { $set: updates });
      }
      updated++;
    }
  }

  return { updated, samples };
}

async function convertOrders(db) {
  const orders = db.collection('orders');
  const cursor = orders.find({
    $or: [
      { subtotal: { $type: 'string' } },
      { shipping: { $type: 'string' } },
      { total: { $type: 'string' } },
      { totalAmount: { $type: 'string' } },
      { 'items.price': { $type: 'string' } }
    ]
  });

  let updated = 0;
  const samples = [];

  while (await cursor.hasNext()) {
    const doc = await cursor.next();
    const updates = {};

    const subtotal = cleanToNumber(doc.subtotal);
    if (subtotal != null && typeof doc.subtotal !== 'number') updates.subtotal = subtotal;

    const shipping = cleanToNumber(doc.shipping);
    if (shipping != null && typeof doc.shipping !== 'number') updates.shipping = shipping;

    const total = cleanToNumber(doc.total || doc.totalAmount);
    if (total != null && typeof (doc.total || doc.totalAmount) !== 'number') updates.total = total;

    if (Array.isArray(doc.items) && doc.items.length > 0) {
      const newItems = doc.items.map(it => {
        const newIt = { ...it };
        if (it && it.price != null && typeof it.price !== 'number') {
          const v = cleanToNumber(it.price);
          if (v != null) newIt.price = v;
        }
        return newIt;
      });
      if (JSON.stringify(newItems) !== JSON.stringify(doc.items)) {
        updates.items = newItems;
      }
    }

    if (Object.keys(updates).length > 0) {
      samples.push({ _id: doc._id, updates });
      if (!DRY) {
        await orders.updateOne({ _id: doc._id }, { $set: updates });
      }
      updated++;
    }
  }

  return { updated, samples };
}

async function run() {
  console.log('MONGO_URI:', MONGO_URI);
  console.log(DRY ? 'Running in DRY-RUN mode (no writes)' : 'Running in LIVE mode (writes enabled)');

  const client = new MongoClient(MONGO_URI, { useUnifiedTopology: true });
  try {
    await client.connect();
    const db = client.db();
    console.log('Connected to DB:', db.databaseName);

    const prodRes = await convertProducts(db);
    console.log(`Products to update: ${prodRes.updated}`);
    if (prodRes.samples.length > 0) console.log('Product sample updates:', prodRes.samples.slice(0, 5));

    const orderRes = await convertOrders(db);
    console.log(`Orders to update: ${orderRes.updated}`);
    if (orderRes.samples.length > 0) console.log('Order sample updates:', orderRes.samples.slice(0, 5));

    if (DRY) {
      console.log('Dry run complete. No documents were modified. To apply changes, re-run without --dry and set MONGO_URI env var.');
    } else {
      console.log('Migration complete. Documents updated.');
    }
  } catch (err) {
    console.error('Migration failed:', err);
  } finally {
    await client.close();
  }
}

run();
