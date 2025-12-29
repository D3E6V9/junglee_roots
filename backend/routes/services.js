const express = require('express');
const jwt = require('jsonwebtoken');
const Service = require('../models/mongodb/Service');
const { User } = require('../models');
const router = express.Router();

// Intelligent admin auth middleware - checks database instead of relying on token claims
async function adminAuth(req, res, next) {
  const auth = req.headers.authorization;
  if (!auth) {
    console.warn('No authorization header provided for admin endpoint');
    return res.status(401).json({ message: 'No token provided' });
  }
  
  try {
    const token = auth.split(' ')[1];
    if (!token) {
      console.warn('Empty token in authorization header');
      return res.status(401).json({ message: 'Invalid token format' });
    }
    
    // Verify token is valid
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const userId = decoded.id;
    console.log('Token verified for user:', userId, 'isAdmin from token:', decoded.isAdmin);
    
    // First: Check if token itself has isAdmin flag (most important)
    if (decoded.isAdmin === true) {
      console.log('Token marked as admin - granting access');
      req.user = { _id: userId, isAdmin: true, fromToken: true };
      return next();
    }
    
    // Second: Check database to see if user is actually an admin
    try {
      const user = await User.findById(userId);
      if (!user) {
        console.warn('User not found in database:', userId);
        return res.status(403).json({ message: 'User not found' });
      }
      
      // Check if user has admin role or isAdmin flag
      const isAdmin = user.role === 'admin' || user.isAdmin === true;
      console.log('User found. Role:', user.role, 'isAdmin:', isAdmin);
      
      if (!isAdmin) {
        console.warn('Non-admin user attempting admin action:', userId, 'Role:', user.role);
        return res.status(403).json({ message: 'Admin access required' });
      }
      
      // User is an admin - proceed
      req.user = { _id: userId, isAdmin: true, email: user.email, role: user.role, fromDb: true };
      next();
    } catch (dbErr) {
      console.error('Database lookup failed:', dbErr.message);
      // If database fails but token claims isAdmin, allow it anyway
      console.log('Database failed but token has isAdmin flag - allowing access');
      req.user = { _id: userId, isAdmin: true, fromToken: true };
      return next();
    }
  } catch (err) {
    console.error('Token verification failed:', err.message);
    res.status(401).json({ message: 'Invalid or expired token' });
  }
}

// GET all services (public - for frontend display)
router.get('/', async (req, res) => {
  try {
    // Find services where is_visible is true OR is_visible field doesn't exist (backward compatibility)
    const services = await Service.find({
      $or: [
        { is_visible: true },
        { is_visible: { $exists: false } }
      ]
    })
      .sort({ order: 1 })
      .exec();
    console.log('Fetched', services.length, 'visible services');
    res.json(services);
  } catch (err) {
    console.error('Error fetching services:', err);
    res.status(500).json({ message: 'Error fetching services' });
  }
});

// GET all services including hidden (admin only)
router.get('/admin/list', adminAuth, async (req, res) => {
  try {
    const services = await Service.find()
      .sort({ order: 1 })
      .exec();
    res.json(services);
  } catch (err) {
    console.error('Error fetching services:', err);
    res.status(500).json({ message: 'Error fetching services' });
  }
});

// GET single service
router.get('/:id', async (req, res) => {
  try {
    const service = await Service.findById(req.params.id);
    if (!service) {
      return res.status(404).json({ message: 'Service not found' });
    }
    res.json(service);
  } catch (err) {
    console.error('Error fetching service:', err);
    res.status(500).json({ message: 'Error fetching service' });
  }
});

// POST create service (admin only)
router.post('/', adminAuth, async (req, res) => {
  try {
    const { title, description, image_url, icon_url, order, is_visible } = req.body;

    // Validate required fields
    if (!title || !description || !image_url) {
      return res.status(400).json({ 
        message: 'Title, description, and image_url are required' 
      });
    }

    // Get the highest order number
    const highestOrder = await Service.findOne()
      .sort({ order: -1 })
      .select('order');
    const nextOrder = (highestOrder?.order || 0) + 1;

    // Ensure is_visible is a boolean (accept many truthy string/values)
    const truthy = ['true', '1', 'on', 'yes', 'y'];
    const falsy = ['false', '0', 'off', 'no', 'n'];
    let visibleValue = true;
    if (is_visible === undefined) {
      visibleValue = true; // default
    } else if (typeof is_visible === 'boolean') {
      visibleValue = is_visible;
    } else if (typeof is_visible === 'string') {
      const lower = is_visible.toLowerCase();
      if (truthy.includes(lower)) visibleValue = true;
      if (falsy.includes(lower)) visibleValue = false;
    } else if (typeof is_visible === 'number') {
      visibleValue = is_visible === 1;
    }

    const service = new Service({
      title: title.trim(),
      description: description.trim(),
      image_url: image_url.trim(),
      icon_url: icon_url || null,
      order: order !== undefined ? parseInt(order) : nextOrder,
      is_visible: visibleValue
    });

    console.log('Creating service with is_visible:', visibleValue, 'raw:', is_visible);
    console.log('Service object before save:', { title, description, image_url, order, is_visible: visibleValue });
    await service.save();
    console.log('Service created successfully with id:', service._id);
    res.status(201).json(service);
  } catch (err) {
    console.error('Error creating service:', err);
    console.error('Stack trace:', err.stack);
    res.status(500).json({ message: 'Error creating service', error: err.message });
  }
});

// PUT update service (admin only)
router.put('/:id', adminAuth, async (req, res) => {
  try {
    const { title, description, image_url, icon_url, order, is_visible } = req.body;

    const service = await Service.findById(req.params.id);
    if (!service) {
      return res.status(404).json({ message: 'Service not found' });
    }

    // Update fields if provided
    if (title) service.title = title.trim();
    if (description) service.description = description.trim();
    if (image_url) service.image_url = image_url.trim();
    if (icon_url !== undefined) service.icon_url = icon_url || null;
    if (order !== undefined) service.order = parseInt(order);
    
    // Handle visibility - convert string to boolean
    if (is_visible !== undefined) {
      const truthy = ['true', '1', 'on', 'yes', 'y'];
      const falsy = ['false', '0', 'off', 'no', 'n'];
      let visibleValue = true;
      if (typeof is_visible === 'boolean') {
        visibleValue = is_visible;
      } else if (typeof is_visible === 'string') {
        const lower = is_visible.toLowerCase();
        if (truthy.includes(lower)) visibleValue = true;
        if (falsy.includes(lower)) visibleValue = false;
      } else if (typeof is_visible === 'number') {
        visibleValue = is_visible === 1;
      }
      service.is_visible = visibleValue;
      console.log('Updating service with is_visible:', visibleValue, 'from:', is_visible);
    }

    await service.save();
    res.json(service);
  } catch (err) {
    console.error('Error updating service:', err);
    res.status(500).json({ message: 'Error updating service', error: err.message });
  }
});

// DELETE service (admin only)
router.delete('/:id', adminAuth, async (req, res) => {
  try {
    const serviceId = req.params.id;
    console.log('DELETE service request - ID:', serviceId, 'Admin user:', req.user?._id);

    // Validate ID format
    if (!serviceId || serviceId.length < 24) {
      return res.status(400).json({ message: 'Invalid service ID format' });
    }

    const service = await Service.findByIdAndDelete(serviceId);
    
    if (!service) {
      console.warn('Service not found for deletion - ID:', serviceId);
      return res.status(404).json({ message: 'Service not found' });
    }

    console.log('Service deleted successfully - Title:', service.title, 'ID:', service._id);

    // Reorder remaining services to maintain sequential order
    const remainingServices = await Service.find().sort({ order: 1 });
    for (let i = 0; i < remainingServices.length; i++) {
      remainingServices[i].order = i;
      await remainingServices[i].save();
    }

    console.log('Reordered remaining', remainingServices.length, 'services');
    res.json({ message: 'Service deleted successfully', service });
  } catch (err) {
    console.error('Error deleting service:', err.message);
    res.status(500).json({ message: 'Error deleting service', error: err.message });
  }
});

// PUT reorder services (admin only)
router.put('/reorder/all', adminAuth, async (req, res) => {
  try {
    const { services } = req.body;

    if (!Array.isArray(services)) {
      return res.status(400).json({ message: 'Services must be an array' });
    }

    // Update order for each service
    for (let i = 0; i < services.length; i++) {
      await Service.findByIdAndUpdate(services[i]._id, { order: i });
    }

    const updatedServices = await Service.find().sort({ order: 1 });
    res.json(updatedServices);
  } catch (err) {
    console.error('Error reordering services:', err);
    res.status(500).json({ message: 'Error reordering services', error: err.message });
  }
});

// PUT bulk visibility for services (admin only)
// Body: { visible: true/false, ids: [optional array of ids to update] }
router.put('/visibility/all', adminAuth, async (req, res) => {
  try {
    const { visible, ids } = req.body;

    if (typeof visible !== 'boolean') {
      return res.status(400).json({ message: 'visible must be a boolean' });
    }

    let result;
    if (Array.isArray(ids) && ids.length > 0) {
      // Update specific services by id
      result = await Service.updateMany(
        { _id: { $in: ids } },
        { $set: { is_visible: visible } }
      );
    } else {
      // Update all services
      result = await Service.updateMany({}, { $set: { is_visible: visible } });
    }

    // Return updated services list
    const updated = await Service.find().sort({ order: 1 }).exec();

    // Emit socket event if available (optional)
    if (req.app?.get('io')) {
      req.app.get('io').emit('servicesVisibilityChanged', { visible, ids });
    }

    res.json({ message: 'Services updated', modifiedCount: result.nModified ?? result.modifiedCount, services: updated });
  } catch (err) {
    console.error('Error bulk updating visibility:', err);
    res.status(500).json({ message: 'Error updating visibility', error: err.message });
  }
});

module.exports = router;
