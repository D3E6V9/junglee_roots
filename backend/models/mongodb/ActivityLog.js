const mongoose = require('mongoose');

const activityLogSchema = new mongoose.Schema({
  actorType: {
    type: String,
    enum: ['user', 'admin', 'system', 'guest'],
    required: true,
    index: true
  },
  actorId: {
    type: mongoose.Schema.Types.ObjectId,
    refPath: 'actorType',
    default: null,
    index: true
  },
  action: {
    type: String,
    required: true,
    index: true
  },
  meta: {
    type: mongoose.Schema.Types.Mixed
  },
  createdAt: {
    type: Date,
    default: Date.now,
    index: true
  }
}, { timestamps: false });

// Compound indexes for common query patterns
activityLogSchema.index({ createdAt: -1, action: 1 }); // For recent activity by action
activityLogSchema.index({ createdAt: -1, actorType: 1 }); // For activity by actor type
activityLogSchema.index({ action: 1, createdAt: -1 }); // For action-based filtering
activityLogSchema.index({ createdAt: -1 }); // TTL-like queries

module.exports = mongoose.model('ActivityLog', activityLogSchema);

