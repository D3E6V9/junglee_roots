const mongoose = require('mongoose');

const serviceSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    trim: true
  },
  description: {
    type: String,
    required: true,
    trim: true
  },
  icon_url: {
    type: String,
    default: null
  },
  image_url: {
    type: String,
    required: true
  },
  image_cloudinary_id: {
    type: String,
    default: null
  },
  order: {
    type: Number,
    default: 0
  },
  is_visible: {
    type: Boolean,
    default: true
  },
  created_at: {
    type: Date,
    default: Date.now
  },
  updated_at: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

// Update the updated_at field before saving
serviceSchema.pre('save', function(next) {
  this.updated_at = Date.now();
  next();
});

module.exports = mongoose.model('Service', serviceSchema);
