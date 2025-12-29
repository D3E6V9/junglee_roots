const mongoose = require('mongoose');

const orderItemSchema = new mongoose.Schema({
  product: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Product',
    required: true
  },
  quantity: {
    type: Number,
    required: true,
    min: 1
  },
  price: {
    type: Number,
    required: true
  },
  selectedSize: String,
  selectedPlanter: String,
  selectedPlanterColor: String,
  productDetails: {
    name: String,
    size: String,
    planterType: String,
    color: String,
    plantSize: Number,
    description: String,
    sku: String,
    category: String,
    fullDescription: String
  }
});

const orderSchema = new mongoose.Schema({
  orderReference: {
    type: String,
    unique: true,
    sparse: true, // Allow multiple documents with null values during creation
    required: false // Will be set by pre-save middleware
  },
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: false,
    default: null
  },
  userDetails: {
    name: {
      type: String,
      required: true
    },
    email: {
      type: String,
      required: true
    },
    phone: {
      type: String,
      required: true
    },
    address: {
      type: String,
      required: true
    }
  },
  // sessionId for guest orders
  sessionId: {
    type: String,
    default: null,
    index: true
  },
  items: [orderItemSchema],
  // stored totals (some code paths use totalAmount, keep for compatibility)
  subtotal: Number,
  taxes: Number,
  shipping: Number,
  totalAmount: {
    type: Number
  },
  total: {
    type: Number
  },
  status: {
    type: String,
    enum: ['pending', 'processing', 'shipped', 'delivered', 'cancelled'],
    default: 'pending',
    index: true
  },
  shippingAddress: {
    street: String,
    city: String,
    state: String,
    zipCode: String,
    country: String
  },
  paymentStatus: {
    type: String,
    enum: ['pending', 'paid', 'failed'],
    default: 'pending',
    index: true
  },
  paymentMethod: String,
  trackingNumber: String
}, {
  timestamps: true
});

// Add indexes for common queries
orderSchema.index({ createdAt: -1 }); // For recent orders
orderSchema.index({ user: 1, createdAt: -1 }); // For user order history
orderSchema.index({ status: 1, createdAt: -1 }); // For status filtering
orderSchema.index({ paymentStatus: 1, createdAt: -1 }); // For payment tracking
orderSchema.index({ 'userDetails.email': 1 }); // For customer lookup

// Generate unique order reference before saving
orderSchema.pre('save', async function(next) {
  try {
    if (!this.orderReference) {
      const date = new Date();
      const year = date.getFullYear().toString().slice(-2);
      const month = (date.getMonth() + 1).toString().padStart(2, '0');
      const day = date.getDate().toString().padStart(2, '0');
      
      // Get count of orders for today to generate sequence
      const todayStart = new Date(date.getFullYear(), date.getMonth(), date.getDate());
      const count = await mongoose.model('Order').countDocuments({
        createdAt: { $gte: todayStart }
      });
      
      // Format: BON-YYMMDD-XXXX where XXXX is sequential number
      this.orderReference = `BON-${year}${month}${day}-${(count + 1).toString().padStart(4, '0')}`;
      console.log('Generated order reference:', this.orderReference);
    }
    next();
  } catch (err) {
    console.error('Error in order reference generation:', err);
    next(err);
  }
});

module.exports = mongoose.model('Order', orderSchema);
