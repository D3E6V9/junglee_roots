const express = require('express');
const PlantStyle = require('../../models/mongodb/PlantStyle');
const adminAuth = require('../../middleware/adminAuth');
const router = express.Router();

// Get all plant styles
router.get('/', async (req, res) => {
  try {
    const styles = await PlantStyle.find({ isActive: true }).sort({ createdAt: -1 });
    res.json(styles);
  } catch (error) {
    console.error('Error fetching plant styles:', error);
    res.status(500).json({ message: 'Failed to fetch plant styles' });
  }
});

// Create new plant style (admin only)
router.post('/', adminAuth, async (req, res) => {
  try {
    const { displayName, description } = req.body;

    if (!displayName) {
      return res.status(400).json({ message: 'Display name is required' });
    }

    const name = displayName.toLowerCase().trim();

    // Check if style already exists
    const existingStyle = await PlantStyle.findOne({ name });
    if (existingStyle) {
      return res.status(400).json({ message: 'This plant style already exists' });
    }

    const newStyle = new PlantStyle({
      name,
      displayName,
      description
    });

    const savedStyle = await newStyle.save();
    res.status(201).json(savedStyle);
  } catch (error) {
    console.error('Error creating plant style:', error);
    res.status(500).json({ message: 'Failed to create plant style' });
  }
});

// Update plant style (admin only)
router.put('/:id', adminAuth, async (req, res) => {
  try {
    const { displayName, description, isActive } = req.body;
    const name = displayName ? displayName.toLowerCase().trim() : undefined;

    const updatedStyle = await PlantStyle.findByIdAndUpdate(
      req.params.id,
      {
        ...(displayName && { displayName, name }),
        ...(description !== undefined && { description }),
        ...(isActive !== undefined && { isActive })
      },
      { new: true, runValidators: true }
    );

    if (!updatedStyle) {
      return res.status(404).json({ message: 'Plant style not found' });
    }

    res.json(updatedStyle);
  } catch (error) {
    console.error('Error updating plant style:', error);
    res.status(500).json({ message: 'Failed to update plant style' });
  }
});

// Delete plant style (admin only)
router.delete('/:id', adminAuth, async (req, res) => {
  try {
    const deletedStyle = await PlantStyle.findByIdAndDelete(req.params.id);

    if (!deletedStyle) {
      return res.status(404).json({ message: 'Plant style not found' });
    }

    res.json({ message: 'Plant style deleted successfully' });
  } catch (error) {
    console.error('Error deleting plant style:', error);
    res.status(500).json({ message: 'Failed to delete plant style' });
  }
});

module.exports = router;
