const mongoose = require('mongoose');

// Video Schema
const videoSchema = new mongoose.Schema({
  cloudinaryPublicId: {
    type: String,
    required: false
  },
  cloudinaryUrl: {
    type: String,
    required: false
  },
  title: String,
  duration: Number, // seconds
  fileSize: Number, // bytes
  uploadedAt: {
    type: Date,
    default: Date.now
  },
  format: {
    type: String,
    enum: ['mp4', 'webm', 'ogv', 'auto'],
    default: 'auto'
  },
  thumbnail: String, // Cloudinary thumbnail URL
  sourceType: {
    type: String,
    enum: ['upload', 'url'],
    default: 'upload'
  }
});

// Overlay Schema
const overlaySchema = new mongoose.Schema({
  enabled: {
    type: Boolean,
    default: true
  },
  heading: {
    type: String,
    maxlength: 100,
    default: 'Artistry in Miniature'
  },
  subheading: {
    type: String,
    maxlength: 300,
    default: 'Discover the ancient art of Bonsai cultivation'
  },
  ctaText: {
    type: String,
    maxlength: 50,
    default: 'Explore Collection'
  },
  ctaLink: {
    type: String,
    default: '/shop'
  },
  textPosition: {
    type: String,
    enum: ['center', 'top', 'bottom'],
    default: 'center'
  },
  backgroundColor: {
    type: String,
    default: 'rgba(0, 0, 0, 0.3)'
  }
});

// Playback Schema
const playbackSchema = new mongoose.Schema({
  autoplay: {
    type: Boolean,
    default: true
  },
  loop: {
    type: Boolean,
    default: true
  },
  muted: {
    type: Boolean,
    default: true
  },
  controls: {
    type: Boolean,
    default: false
  },
  preload: {
    type: String,
    enum: ['none', 'metadata', 'auto'],
    default: 'metadata'
  }
});

// Version History Schema
const versionHistorySchema = new mongoose.Schema({
  version: Number,
  videoUrl: String,
  overlay: mongoose.Schema.Types.Mixed,
  playback: mongoose.Schema.Types.Mixed,
  archivedAt: Date
});

// Metadata Schema
const metadataSchema = new mongoose.Schema({
  viewCount: {
    type: Number,
    default: 0
  },
  lastModifiedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  description: String,
  tags: [String]
});

// Main Content Schema
const contentSchema = new mongoose.Schema({
  contentType: {
    type: String,
    enum: ['hero-video', 'banner', 'hero-overlay', 'logo'],
    default: 'hero-video',
    required: true
  },
  
  video: {
    type: videoSchema,
    required: true
  },
  
  overlay: {
    type: overlaySchema,
    default: () => ({})
  },
  
  playback: {
    type: playbackSchema,
    default: () => ({})
  },
  
  status: {
    type: String,
    enum: ['draft', 'published', 'archived'],
    default: 'draft',
    required: true
  },
  
  version: {
    type: Number,
    default: 1
  },
  
  previousVersions: [versionHistorySchema],
  
  metadata: {
    type: metadataSchema,
    default: () => ({})
  },

  // Logo for navbar branding
  logo: {
    cloudinaryPublicId: String,
    cloudinaryUrl: String,
    uploadedAt: {
      type: Date,
      default: null
    }
  }
}, { timestamps: true });

// Index for fast queries
contentSchema.index({ contentType: 1, status: 1 });
contentSchema.index({ createdAt: -1 });
contentSchema.index({ status: 1 });

const Content = mongoose.model('Content', contentSchema);

module.exports = Content;
