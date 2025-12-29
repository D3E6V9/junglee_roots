const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  email: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    lowercase: true,
    match: [/^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/, 'Please enter a valid email']
  },
  password: {
    type: String,
    required: function() {
      return !this.googleId; // Password only required for manual registration
    },
    minlength: 6
  },
  name: {
    type: String,
    trim: true
  },
  phone: {
    type: String,
    trim: true
  },
  address: {
    type: String,
    trim: true
  },
  profilePhoto: {
    type: String,
    default: 'https://www.gravatar.com/avatar/00000000000000000000000000000000?d=mp&f=y'
  },
  role: {
    type: String,
    enum: ['user', 'admin'],
    default: 'user'
  },
  isAdmin: {
    type: Boolean,
    default: false
  },
  googleId: {
    type: String,
    sparse: true,
    unique: true
  },
  lastLogin: {
    type: Date,
    default: Date.now
  },
  active: {
    type: Boolean,
    default: true
  },
  passwordResetToken: String,
  passwordResetExpires: Date,
  emailVerified: {
    type: Boolean,
    default: false
  },
  emailVerificationToken: String,
  emailVerificationExpires: Date
}, {
  timestamps: true
});

// Add indexes for common queries
// Note: email and googleId already have indexes from unique: true, so we skip those
userSchema.index({ lastLogin: -1 }); // For active user queries
userSchema.index({ createdAt: -1 }); // For new user queries
userSchema.index({ lastLogin: -1, createdAt: -1 }); // For active users this month

// Pre-save middleware
userSchema.pre('save', function(next) {
  if (this.isModified('lastLogin')) {
    this.lastLogin = Date.now();
  }
  next();
});

module.exports = mongoose.model('User', userSchema);
