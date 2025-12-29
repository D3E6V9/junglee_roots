const ActivityLog = require('../models/mongodb/ActivityLog');

async function logActivity(actorType, actorId, action, meta = {}) {
  try {
    const entry = new ActivityLog({ actorType, actorId: actorId || null, action, meta });
    await entry.save();
  } catch (err) {
    // Logging failure should not crash main flow
    console.error('Failed to write activity log:', err);
  }
}

module.exports = { logActivity };
