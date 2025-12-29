const mongoose = require('mongoose');

// User Schema
const userSchema = new mongoose.Schema({
  username: {
    type: String,
    required: true,
    unique: true
  },
  email: {
    type: String,
    required: true,
    unique: true
  },
  passwordHash: {
    type: String,
    required: false // Optional for OAuth users
  },
  name: String,
  profilePhoto: String,
  isAdmin: {
    type: Boolean,
    default: false
  }
}, { timestamps: true }); // Adds createdAt and updatedAt fields

// Session Schema
const sessionSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  token: {
    type: String,
    required: true
  },
  expiresAt: {
    type: Date,
    required: true
  }
}, { timestamps: true });

// Password Reset Token Schema
const passwordResetTokenSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  token: {
    type: String,
    required: true
  },
  expiresAt: {
    type: Date,
    required: true
  }
}, { timestamps: true });

// Event Schema
const eventSchema = new mongoose.Schema({
  eventType: {
    type: String,
    required: true
  },
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  sessionId: String,
  productId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Product'
  },
  eventData: mongoose.Schema.Types.Mixed,
  timestamp: {
    type: Date,
    default: Date.now
  }
});

// Daily Metrics Schema
const dailyMetricsSchema = new mongoose.Schema({
  metricDate: {
    type: Date,
    required: true
  },
  metricType: {
    type: String,
    required: true
  },
  value: {
    type: Number,
    required: true
  }
}, { timestamps: true });

// Product Analytics Schema
const productAnalyticsSchema = new mongoose.Schema({
  productId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Product',
    required: true
  },
  metricDate: {
    type: Date,
    required: true
  },
  views: {
    type: Number,
    default: 0
  },
  purchases: {
    type: Number,
    default: 0
  }
}, { timestamps: true });

// Create and export models
const User = mongoose.model('User', userSchema);
const Session = mongoose.model('Session', sessionSchema);
const PasswordResetToken = mongoose.model('PasswordResetToken', passwordResetTokenSchema);
const Event = mongoose.model('Event', eventSchema);
const DailyMetrics = mongoose.model('DailyMetrics', dailyMetricsSchema);
const ProductAnalytics = mongoose.model('ProductAnalytics', productAnalyticsSchema);

module.exports = {
  User,
  Session,
  PasswordResetToken,
  Event,
  DailyMetrics,
  ProductAnalytics
};
