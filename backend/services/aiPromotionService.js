const Promotion = require('../models/mongodb/Promotion');

const ALLOWED_PROJECTION = {
  code: 1,
  name: 1,
  discount: 1,
  description: 1,
  active: 1,
  expiresAt: 1,
  appliesTo: 1,
  createdAt: 1,
  updatedAt: 1
};

function sanitizePromo(doc) {
  if (!doc) return null;
  const obj = (doc.toObject && typeof doc.toObject === 'function') ? doc.toObject() : doc;
  const result = { id: obj._id ? String(obj._id) : obj.id };
  Object.keys(ALLOWED_PROJECTION).forEach(k => {
    if (Object.prototype.hasOwnProperty.call(obj, k)) result[k] = obj[k];
  });
  // If appliesTo is populated with product documents, expose readable names
  if (Array.isArray(obj.appliesTo) && obj.appliesTo.length > 0) {
    result.appliesToNames = obj.appliesTo.map(p => p.name || String(p));
  } else {
    result.appliesToNames = [];
  }
  return result;
}

async function getAllPromotions() {
  // Populate `appliesTo` with product names when available
  const docs = await Promotion.find({}, ALLOWED_PROJECTION).populate('appliesTo', 'name').lean();
  return docs.map(sanitizePromo);
}

async function getPromotionByCode(code) {
  if (!code) return null;
  const doc = await Promotion.findOne({ code }, ALLOWED_PROJECTION).populate('appliesTo', 'name');
  return sanitizePromo(doc);
}

module.exports = {
  getAllPromotions,
  getPromotionByCode,
  _ALLOWED_PROJECTION: ALLOWED_PROJECTION
};
