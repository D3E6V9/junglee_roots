/**
 * Migration script: Re-upload SVG logos stored as Cloudinary RAW resource
 * to image resource_type (image/svg) and update Content documents.
 *
 * Usage: node migrate-raw-logos-to-image.js [--dry-run]
 */
require('dotenv').config();
const mongoose = require('mongoose');
const https = require('https');
const Content = require('../models/mongodb/Content');
const imageService = require('../services/imageService');
const { sanitizeSvg } = require('../utils/svgSanitizer');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/bonsai';

async function fetchUrlBuffer(url) {
  return new Promise((resolve, reject) => {
    try {
      https.get(url, (res) => {
        const chunks = [];
        res.on('data', (c) => chunks.push(c));
        res.on('end', () => resolve(Buffer.concat(chunks)));
        res.on('error', reject);
      }).on('error', reject);
    } catch (err) {
      reject(err);
    }
  });
}

async function migrate({ dryRun = false } = {}) {
  await mongoose.connect(MONGODB_URI, { useNewUrlParser: true, useUnifiedTopology: true });
  console.log('Connected to MongoDB');

  try {
    // Find all content docs that have a logo URL
    const candidates = await Content.find({ 'logo.cloudinaryUrl': { $exists: true, $ne: null, $ne: '' } });
    console.log(`Found ${candidates.length} content docs with logo entries`);

    for (const doc of candidates) {
      const cur = doc.logo;
      if (!cur || !cur.cloudinaryUrl) continue;

      // Heuristic: Cloudinary raw uploads contain /raw/upload/ in the URL
      const isRaw = String(cur.cloudinaryUrl).includes('/raw/upload') || String(cur.cloudinaryUrl).includes('/raw/upload/');

      // Also check that the content looks like an SVG by fetching the URL and checking for <svg
      let buffer = null;
      try {
        buffer = await fetchUrlBuffer(cur.cloudinaryUrl);
      } catch (err) {
        console.warn(`  - Unable to fetch URL for ${doc._id}: ${err.message}. Skipping.`);
        continue;
      }

      // Quick check for SVG markers
      const text = buffer.toString('utf8').slice(0, 1000);
      const looksSvg = /<svg[\s>]/i.test(text) || /^<\?xml/.test(text);
      if (!looksSvg) {
        console.log(`  - Content ${doc._id} logo does not look like SVG; skipping.`);
        continue;
      }

      if (!isRaw) {
        console.log(`  - Content ${doc._id} logo is likely already an image resource (not raw). Skipping.`);
        continue;
      }

      console.log(`  - Migrating content ${doc._id} (publicId: ${cur.cloudinaryPublicId})`);

      // Sanitize SVG
      let sanitized = null;
      try {
        sanitized = sanitizeSvg(buffer.toString('utf8'));
      } catch (err) {
        console.warn(`    - SVG sanitization failed for ${doc._id}: ${err.message}. Skipping.`);
        continue;
      }

      if (dryRun) {
        console.log(`    - Dry run: would re-upload sanitized SVG (len=${sanitized.length})`);
        continue;
      }

      // Upload sanitized SVG back to Cloudinary using imageService (will force image resource)
      try {
        const uploadResult = await imageService.uploadImageToCloudinary(Buffer.from(sanitized, 'utf8'), `navbar-logo-migrate-${doc._id}`);

        // Save previous logo info in case rollback needed
        doc.logoPrevious = doc.logo || {};

        // Update to new logo
        doc.logo = {
          cloudinaryPublicId: uploadResult.publicId,
          cloudinaryUrl: uploadResult.url,
          uploadedAt: new Date()
        };

        await doc.save();
        console.log(`    - Migrated and updated Content ${doc._id} → ${uploadResult.publicId}`);
      } catch (err) {
        console.error(`    - Failed to upload or save for ${doc._id}:`, err.message || err);
      }
    }

  } finally {
    await mongoose.connection.close();
    console.log('MongoDB connection closed');
  }
}

// Allow direct invocation
const args = process.argv.slice(2);
const dryRun = args.includes('--dry-run');

if (require.main === module) {
  migrate({ dryRun }).catch((err) => {
    console.error('Migration failed:', err);
    process.exit(1);
  });
}

module.exports = { migrate };
