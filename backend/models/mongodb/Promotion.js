const mongoose = require('mongoose');

const promotionSchema = new mongoose.Schema({
  code: {
    type: String,
    required: true,
    unique: true
  },
  // Human-friendly title for the promotion (not the coupon code)
  name: {
    type: String
  },
  discount: {
    type: Number,
    required: true
  },
  // Optional list of specific products this promotion applies to
  appliesTo: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Product' }],
  description: String,
  active: {
    type: Boolean,
    default: true
  },
  expiresAt: Date
}, {
  timestamps: true
});

module.exports = mongoose.model('Promotion', promotionSchema);
