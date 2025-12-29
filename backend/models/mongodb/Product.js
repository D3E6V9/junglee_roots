const mongoose = require('mongoose');

const sizeOptionSchema = new mongoose.Schema({
  size: {
    type: String,
    required: true
  },
  price: Number,
  onSale: {
    type: Boolean,
    default: false
  },
  stock: {
    type: Number,
    required: true,
    min: 0,
    default: 0
  }
});

const planterOptionSchema = new mongoose.Schema({
  type: {
    type: String,
    required: true
  },
  price: Number,
  isFree: {
    type: Boolean,
    default: false
  }
});

const imageSchema = new mongoose.Schema({
  url: {
    type: String,
    required: true
  },
  alt: {
    type: String,
    default: ''
  },
  title: {
    type: String,
    default: ''
  },
  sourceType: {
    type: String,
    enum: ['upload', 'url'],
    default: 'upload'
  },
  cloudinaryPublicId: String,
  thumbnail: String,
  order: {
    type: Number,
    default: 0
  },
  uploadedAt: {
    type: Date,
    default: Date.now
  }
});

const notificationSchema = new mongoose.Schema({
  message: {
    type: String,
    maxlength: 200
  },
  type: {
    type: String,
    enum: ['offer', 'discount', 'info', 'warning'],
    default: 'info'
  },
  active: {
    type: Boolean,
    default: false
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

const productSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true
  },
  description: String,
  price: {
    type: Number,
    required: true
  },
  originalPrice: Number,
  stock: {
    type: Number,
    required: true,
    default: 0,
    min: 0
  },
  status: {
    type: String,
    enum: ['active', 'on-sale'],
    default: 'active'
  },
  featured: {
    type: Boolean,
    default: false
  },
  newArrival: {
    type: Boolean,
    default: false
  },
  onSale: {
    type: Boolean,
    default: false
  },
  style: {
    type: String
  },
  age: {
    type: Number,
    min: 0
  },
  plantSize: {
    type: Number,
    min: 0,
    description: 'Plant size in centimeters (cm)'
  },
  careInstructions: String,
  image_url: String,
  images: {
    type: [imageSchema],
    default: [],
    validate: {
      validator: function(arr) {
        return arr.length <= 8;
      },
      message: 'Maximum 8 images allowed per product'
    }
  },
  primaryImageIndex: {
    type: Number,
    default: 0
  },
  badges: [{ type: String }],
  sizeOptions: [{
    size: {
      type: String,
      required: true
    },
    price: Number,
    onSale: {
      type: Boolean,
        default: false
    }
  }],
  notification: {
    type: notificationSchema,
    default: null
  }
}, {
  timestamps: true
});

// Add indexes for common queries
productSchema.index({ createdAt: -1 }); // For recent products
productSchema.index({ tags: 1 }); // For tag filtering
productSchema.index({ name: 'text', description: 'text' }); // For text search
productSchema.index({ tags: 1, createdAt: -1 }); // For featured/new products

module.exports = mongoose.model('Product', productSchema);
