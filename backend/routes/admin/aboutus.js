const express = require('express');
const router = express.Router();
const multer = require('multer');
const adminAuth = require('../../middleware/adminAuth');
const AboutUs = require('../../models/mongodb/AboutUs');
const imageService = require('../../services/imageService');

// Configure multer for image uploads
const imageUpload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024 // 5MB
  },
  fileFilter: (req, file, cb) => {
    const allowedMimes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
    if (allowedMimes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Only JPG, PNG, WebP, and GIF images allowed'), false);
    }
  }
});

// GET - Retrieve AboutUs content (PUBLIC - no auth required)
router.get('/', async (req, res) => {
  try {
    const aboutUs = await AboutUs.getInstance();
    if (!aboutUs) {
      return res.status(404).json({ error: 'About Us content not found' });
    }
    res.json(aboutUs);
  } catch (error) {
    console.error('Error fetching AboutUs:', error);
    res.status(500).json({ error: 'Failed to fetch AboutUs content', details: error.message });
  }
});

// PUT - Update mission and vision
router.put('/mission-vision', adminAuth, async (req, res) => {
  try {
    const { mission, vision } = req.body;

    if (!mission || !vision) {
      return res.status(400).json({ error: 'Mission and vision content are required' });
    }

    const aboutUs = await AboutUs.getInstance();
    aboutUs.missionVision = {
      mission: { title: 'Our Mission', content: mission },
      vision: { title: 'Our Vision', content: vision }
    };
    aboutUs.lastModifiedAt = new Date();
    await aboutUs.save();

    req.app.get('io')?.emit('aboutUsUpdated', { section: 'missionVision' });

    res.json({ message: 'Mission and vision updated successfully', data: aboutUs });
  } catch (error) {
    console.error('Error updating mission/vision:', error);
    res.status(500).json({ error: 'Failed to update mission and vision' });
  }
});

// PUT - Update contact information
router.put('/contact-info', adminAuth, async (req, res) => {
  try {
    const { email, phone, address } = req.body;

    if (!email || !phone || !address) {
      return res.status(400).json({ error: 'All contact fields are required' });
    }

    const aboutUs = await AboutUs.getInstance();
    aboutUs.contactInfo = { email, phone, address };
    aboutUs.lastModifiedAt = new Date();
    await aboutUs.save();

    req.app.get('io')?.emit('aboutUsUpdated', { section: 'contactInfo' });

    res.json({ message: 'Contact information updated successfully', data: aboutUs });
  } catch (error) {
    console.error('Error updating contact info:', error);
    res.status(500).json({ error: 'Failed to update contact information' });
  }
});

// PUT - Update values
router.put('/values', adminAuth, async (req, res) => {
  try {
    const { values } = req.body;

    if (!Array.isArray(values) || values.length === 0) {
      return res.status(400).json({ error: 'Valid values array is required' });
    }

    const aboutUs = await AboutUs.getInstance();
    aboutUs.values = values.map((v, index) => ({
      title: v.title,
      description: v.description,
      icon: v.icon,
      order: v.order ?? index
    }));
    aboutUs.lastModifiedAt = new Date();
    await aboutUs.save();

    req.app.get('io')?.emit('aboutUsUpdated', { section: 'values' });

    res.json({ message: 'Values updated successfully', data: aboutUs });
  } catch (error) {
    console.error('Error updating values:', error);
    res.status(500).json({ error: 'Failed to update values' });
  }
});

// PUT - Update stats
router.put('/stats', adminAuth, async (req, res) => {
  try {
    const { stats } = req.body;

    if (!Array.isArray(stats) || stats.length === 0) {
      return res.status(400).json({ error: 'Valid stats array is required' });
    }

    const aboutUs = await AboutUs.getInstance();
    aboutUs.stats = stats.map((s, index) => ({
      number: s.number,
      label: s.label,
      order: s.order ?? index
    }));
    aboutUs.lastModifiedAt = new Date();
    await aboutUs.save();

    req.app.get('io')?.emit('aboutUsUpdated', { section: 'stats' });

    res.json({ message: 'Stats updated successfully', data: aboutUs });
  } catch (error) {
    console.error('Error updating stats:', error);
    res.status(500).json({ error: 'Failed to update stats' });
  }
});

// POST - Add team member
router.post('/team-members', adminAuth, imageUpload.single('image'), async (req, res) => {
  try {
    const { name, role, bio } = req.body;

    if (!name || !role || !bio) {
      return res.status(400).json({ error: 'Name, role, and bio are required' });
    }

    if (!req.file) {
      return res.status(400).json({ error: 'Team member image is required' });
    }

    // Upload image to Cloudinary
    const imageData = await imageService.uploadImageToCloudinary(
      req.file.buffer,
      `team_member_${Date.now()}`
    );

    const aboutUs = await AboutUs.getInstance();

    const newMember = {
      name: name.trim(),
      role: role.trim(),
      bio: bio.trim(),
      image: {
        url: imageData.url,
        cloudinaryPublicId: imageData.publicId,
        uploadedAt: new Date()
      },
      order: aboutUs.teamMembers.length,
      createdAt: new Date()
    };

    aboutUs.teamMembers.push(newMember);
    aboutUs.lastModifiedAt = new Date();
    await aboutUs.save();

    req.app.get('io')?.emit('aboutUsUpdated', { section: 'teamMembers', action: 'add' });

    res.status(201).json({ message: 'Team member added successfully', data: newMember });
  } catch (error) {
    console.error('Error adding team member:', error);
    res.status(500).json({ error: 'Failed to add team member', details: error.message });
  }
});

// PUT - Update team member
router.put('/team-members/:memberId', adminAuth, imageUpload.single('image'), async (req, res) => {
  try {
    const { name, role, bio } = req.body;
    const { memberId } = req.params;

    const aboutUs = await AboutUs.getInstance();
    const member = aboutUs.teamMembers.id(memberId);

    if (!member) {
      return res.status(404).json({ error: 'Team member not found' });
    }

    // Update text fields
    if (name) member.name = name.trim();
    if (role) member.role = role.trim();
    if (bio) member.bio = bio.trim();

    // Update image if provided
    if (req.file) {
      // Delete old image from Cloudinary
      if (member.image.cloudinaryPublicId) {
        await imageService.deleteImageFromCloudinary(member.image.cloudinaryPublicId);
      }

      const imageData = await imageService.uploadImageToCloudinary(
        req.file.buffer,
        `team_member_${Date.now()}`
      );

      member.image = {
        url: imageData.url,
        cloudinaryPublicId: imageData.publicId,
        uploadedAt: new Date()
      };
    }

    aboutUs.lastModifiedAt = new Date();
    await aboutUs.save();

    req.app.get('io')?.emit('aboutUsUpdated', { section: 'teamMembers', action: 'update' });

    res.json({ message: 'Team member updated successfully', data: member });
  } catch (error) {
    console.error('Error updating team member:', error);
    res.status(500).json({ error: 'Failed to update team member', details: error.message });
  }
});

// DELETE - Remove team member
router.delete('/team-members/:memberId', adminAuth, async (req, res) => {
  try {
    const { memberId } = req.params;

    const aboutUs = await AboutUs.getInstance();
    const member = aboutUs.teamMembers.id(memberId);

    if (!member) {
      return res.status(404).json({ error: 'Team member not found' });
    }

    // Delete image from Cloudinary
    if (member.image.cloudinaryPublicId) {
      await imageService.deleteImageFromCloudinary(member.image.cloudinaryPublicId);
    }

    aboutUs.teamMembers.id(memberId).deleteOne();
    aboutUs.lastModifiedAt = new Date();
    await aboutUs.save();

    req.app.get('io')?.emit('aboutUsUpdated', { section: 'teamMembers', action: 'delete' });

    res.json({ message: 'Team member removed successfully' });
  } catch (error) {
    console.error('Error removing team member:', error);
    res.status(500).json({ error: 'Failed to remove team member' });
  }
});

// PUT - Reorder team members
router.put('/team-members/reorder', adminAuth, async (req, res) => {
  try {
    const { members } = req.body;

    if (!Array.isArray(members)) {
      return res.status(400).json({ error: 'Members array is required' });
    }

    const aboutUs = await AboutUs.getInstance();

    // Update order for each member
    members.forEach((m, index) => {
      const member = aboutUs.teamMembers.id(m._id);
      if (member) {
        member.order = index;
      }
    });

    aboutUs.lastModifiedAt = new Date();
    await aboutUs.save();

    req.app.get('io')?.emit('aboutUsUpdated', { section: 'teamMembers', action: 'reorder' });

    res.json({ message: 'Team members reordered successfully' });
  } catch (error) {
    console.error('Error reordering team members:', error);
    res.status(500).json({ error: 'Failed to reorder team members' });
  }
});

// PUT - Update CTA section
router.put('/cta-section', adminAuth, async (req, res) => {
  try {
    const { heading, description, primaryButtonText, secondaryButtonText } = req.body;

    const aboutUs = await AboutUs.getInstance();
    aboutUs.ctaSection = {
      heading: heading || aboutUs.ctaSection.heading,
      description: description || aboutUs.ctaSection.description,
      primaryButtonText: primaryButtonText || aboutUs.ctaSection.primaryButtonText,
      secondaryButtonText: secondaryButtonText || aboutUs.ctaSection.secondaryButtonText
    };
    aboutUs.lastModifiedAt = new Date();
    await aboutUs.save();

    req.app.get('io')?.emit('aboutUsUpdated', { section: 'ctaSection' });

    res.json({ message: 'CTA section updated successfully', data: aboutUs });
  } catch (error) {
    console.error('Error updating CTA section:', error);
    res.status(500).json({ error: 'Failed to update CTA section' });
  }
});

// PUT - Update hero section with image
router.put('/hero-section', adminAuth, imageUpload.single('heroImage'), async (req, res) => {
  try {
    const { title, subtitle } = req.body;

    console.log('Hero section update request:', { title, subtitle, hasFile: !!req.file });
    if (req.file) {
      console.log('File details:', { name: req.file.originalname, size: req.file.size, mimetype: req.file.mimetype });
    }

    if (!title || !subtitle) {
      return res.status(400).json({ error: 'Title and subtitle are required' });
    }

    const aboutUs = await AboutUs.getInstance();
    console.log('Current hero section before update:', aboutUs.heroSection);
    
    // Initialize heroSection if it doesn't exist or is incomplete
    if (!aboutUs.heroSection) {
      aboutUs.heroSection = {};
    }

    // Update text fields
    aboutUs.heroSection.title = title;
    aboutUs.heroSection.subtitle = subtitle;

    // Handle image upload if provided
    if (req.file) {
      try {
        // Delete old image if exists
        if (aboutUs.heroSection.heroImage?.cloudinaryPublicId) {
          console.log('Deleting old image:', aboutUs.heroSection.heroImage.cloudinaryPublicId);
          await imageService.deleteImageFromCloudinary(aboutUs.heroSection.heroImage.cloudinaryPublicId);
        }

        // Upload new image to Cloudinary
        console.log('Uploading new image to Cloudinary...');
        const uploadResult = await imageService.uploadImageToCloudinary(req.file.buffer, `aboutus-hero-${Date.now()}`);
        console.log('Cloudinary upload result:', uploadResult);

        // Initialize heroImage object if it doesn't exist
        if (!aboutUs.heroSection.heroImage) {
          aboutUs.heroSection.heroImage = {};
        }

        aboutUs.heroSection.heroImage.url = uploadResult.url;
        aboutUs.heroSection.heroImage.cloudinaryPublicId = uploadResult.publicId;
        console.log('Updated hero image:', aboutUs.heroSection.heroImage);
      } catch (imgError) {
        console.error('Image upload error:', imgError);
        return res.status(400).json({ error: 'Failed to upload image: ' + imgError.message });
      }
    }

    aboutUs.lastModifiedAt = new Date();
    await aboutUs.save();

    console.log('Hero section after save:', aboutUs.heroSection);
    req.app.get('io')?.emit('aboutUsUpdated', { section: 'heroSection' });

    res.json({ message: 'Hero section updated successfully', data: aboutUs });
  } catch (error) {
    console.error('Error updating hero section:', error);
    res.status(500).json({ error: 'Failed to update hero section', details: error.message });
  }
});

module.exports = router;
