const express = require('express');
const router = express.Router();
const adminAuth = require('../../middleware/adminAuth');
const ChatbotInfo = require('../../models/mongodb/ChatbotInfo');
const { encryptText, decryptText } = require('../../utils/encryption');

// GET /api/admin/chatbot-info - list entries (admin)
router.get('/', adminAuth, async (req, res) => {
  try {
    const items = await ChatbotInfo.find().sort({ createdAt: -1 }).lean();
    // Do not return decrypted prompt by default in list for safety
    const sanitized = items.map(i => ({
      _id: i._id,
      title: i.title,
      tone: i.tone,
      description: i.description,
      visibility: i.visibility,
      isActive: i.isActive,
      createdAt: i.createdAt,
      updatedAt: i.updatedAt
    }));
    res.json({ data: sanitized });
  } catch (err) {
    console.error('Error listing ChatbotInfo:', err.message);
    res.status(500).json({ message: 'Failed to list Chatbot information' });
  }
});

// GET /api/admin/chatbot-info/:id - view single entry (admin)
router.get('/:id', adminAuth, async (req, res) => {
  try {
    const { id } = req.params;
    const item = await ChatbotInfo.findById(id).lean();
    if (!item) return res.status(404).json({ message: 'Chatbot info not found' });

    const prompt = decryptText(item.promptEncrypted);
    res.json({ data: { ...item, prompt } });
  } catch (err) {
    console.error('Error fetching ChatbotInfo:', err.message);
    res.status(500).json({ message: 'Failed to fetch Chatbot information' });
  }
});

// POST /api/admin/chatbot-info - create new entry
router.post('/', adminAuth, async (req, res) => {
  try {
    const { title, prompt, visibility, tags } = req.body || {};
    if (!title || !prompt) return res.status(400).json({ message: 'title and prompt are required' });

    const encrypted = encryptText(prompt);
    const doc = new ChatbotInfo({
      title: String(title).trim(),
      promptEncrypted: encrypted,
      tone: 'default',
      description: '',
      visibility: visibility || 'private',
      metadata: { tags: Array.isArray(tags) ? tags : [] },
      createdBy: req.user._id
    });
    await doc.save();

    req.app.get('io')?.emit('chatbotInfoUpdated', { action: 'create', id: doc._id });

    res.status(201).json({ message: 'Chatbot info created', id: doc._id });
  } catch (err) {
    console.error('Error creating ChatbotInfo:', err.message);
    res.status(500).json({ message: 'Failed to create Chatbot information' });
  }
});

// PUT /api/admin/chatbot-info/:id - update entry
router.put('/:id', adminAuth, async (req, res) => {
  try {
    const { id } = req.params;
    const { title, prompt, visibility, tags } = req.body || {};
    const item = await ChatbotInfo.findById(id);
    if (!item) return res.status(404).json({ message: 'Chatbot info not found' });

    if (title) item.title = String(title).trim();
    if (typeof visibility === 'string') item.visibility = visibility;
    if (Array.isArray(tags)) item.metadata.tags = tags;

    if (typeof prompt === 'string' && prompt.length > 0) {
      item.promptEncrypted = encryptText(prompt);
    }

    item.metadata.lastEditedBy = req.user._id;
    await item.save();

    req.app.get('io')?.emit('chatbotInfoUpdated', { action: 'update', id: item._id });

    res.json({ message: 'Chatbot info updated', id: item._id });
  } catch (err) {
    console.error('Error updating ChatbotInfo:', err.message);
    res.status(500).json({ message: 'Failed to update Chatbot information' });
  }
});

// DELETE /api/admin/chatbot-info/:id - delete entry
router.delete('/:id', adminAuth, async (req, res) => {
  try {
    const { id } = req.params;
    const item = await ChatbotInfo.findById(id);
    if (!item) return res.status(404).json({ message: 'Chatbot info not found' });
    await item.deleteOne();

    req.app.get('io')?.emit('chatbotInfoUpdated', { action: 'delete', id });

    res.json({ message: 'Chatbot info deleted' });
  } catch (err) {
    console.error('Error deleting ChatbotInfo:', err.message);
    res.status(500).json({ message: 'Failed to delete Chatbot information' });
  }
});

// PUT /api/admin/chatbot-info/:id/set-active - set this entry as the active chatbot instructions
router.put('/:id/set-active', adminAuth, async (req, res) => {
  try {
    const { id } = req.params;
    
    // Verify the entry exists
    const item = await ChatbotInfo.findById(id);
    if (!item) return res.status(404).json({ message: 'Chatbot info not found' });
    
    // Remove active flag from all other entries
    await ChatbotInfo.updateMany(
      { _id: { $ne: id } },
      { isActive: false }
    );
    
    // Set this entry as active
    item.isActive = true;
    item.metadata.lastEditedBy = req.user._id;
    await item.save();

    req.app.get('io')?.emit('chatbotInfoUpdated', { action: 'set-active', id });

    res.json({ message: 'Chatbot instructions set as active', id: item._id });
  } catch (err) {
    console.error('Error setting active ChatbotInfo:', err.message);
    res.status(500).json({ message: 'Failed to set active Chatbot information' });
  }
});

module.exports = router;