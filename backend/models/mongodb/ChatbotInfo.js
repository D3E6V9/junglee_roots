const mongoose = require('mongoose');

const chatbotInfoSchema = new mongoose.Schema({
  title: { type: String, required: true },
  // We store encrypted prompt data as an object
  promptEncrypted: {
    iv: { type: String, default: null },
    data: { type: String, default: null },
    plain: { type: Boolean, default: false }
  },
  tone: { type: String, default: 'friendly' },
  description: { type: String, default: '' },
  visibility: { type: String, enum: ['private', 'public'], default: 'private' },
  isActive: { type: Boolean, default: false }, // Marks this as the active instruction set for the AI
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  metadata: {
    tags: [String],
    lastEditedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
  }
}, { timestamps: true });

// Add indexes for quick admin queries
chatbotInfoSchema.index({ visibility: 1, createdAt: -1 });

const ChatbotInfo = mongoose.model('ChatbotInfo', chatbotInfoSchema);
module.exports = ChatbotInfo;