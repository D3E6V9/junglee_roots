const Product = require('../models/mongodb/Product');
const { formatPrice } = require('../utils/currency');

// Allowed projection for AI / public product queries
// Expanded to include the fields you listed (read-only for AI)
const ALLOWED_PROJECTION = {
  name: 1,
  description: 1,
  price: 1,
  originalPrice: 1,
  stock: 1,
  status: 1,
  featured: 1,
  newArrival: 1,
  onSale: 1,
  style: 1,
  age: 1,
  careInstructions: 1,
  image_url: 1,
  primaryImageIndex: 1,
  badges: 1,
  category: 1,
  notification: 1,
  images: 1,
  sizeOptions: 1,
  createdAt: 1,
  updatedAt: 1
};

function sanitizeProduct(doc) {
  if (!doc) return null;
  const obj = (doc.toObject && typeof doc.toObject === 'function') ? doc.toObject() : doc;
  // Build a sanitized object containing only allowed keys (and id)
  const result = { id: obj._id ? String(obj._id) : obj.id };
  const keys = Object.keys(ALLOWED_PROJECTION);
  keys.forEach(k => {
    if (Object.prototype.hasOwnProperty.call(obj, k)) result[k] = obj[k];
  });
  // Normalize price if it's stored as a string containing currency symbols
  if (Object.prototype.hasOwnProperty.call(result, 'price')) {
    const raw = result.price;
    if (typeof raw === 'string') {
      const cleaned = raw.replace(/[^0-9.\-]/g, '');
      const num = Number(cleaned);
      if (!Number.isNaN(num)) {
        if (!result.originalPrice) result.originalPrice = raw;
        result.price = num;
      }
    }
    // Add a formatted price field for presentation
    result.priceFormatted = result.price != null ? formatPrice(result.price) : '';
  } else {
    result.priceFormatted = '';
  }

  return result;
}

async function getProductById(id) {
  // Use mongoose projection to minimize data transferred
  const product = await Product.findById(id, ALLOWED_PROJECTION);
  return sanitizeProduct(product);
}

async function searchProducts({ search, limit = 20 } = {}) {
  const query = {};
  if (search) {
    query.$or = [
      { name: { $regex: search, $options: 'i' } },
      { description: { $regex: search, $options: 'i' } }
    ];
  }

  const parsedLimit = Math.min(parseInt(limit) || 20, 100);
  const docs = await Product.find(query, ALLOWED_PROJECTION).limit(parsedLimit);
  return docs.map(sanitizeProduct);
}

module.exports = {
  getProductById,
  searchProducts,
  _ALLOWED_PROJECTION: ALLOWED_PROJECTION // exported for tests if needed
};
