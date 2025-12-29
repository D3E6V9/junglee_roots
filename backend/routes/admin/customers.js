const express = require('express');
const router = express.Router();
const User = require('../../models/mongodb/User');
const adminAuth = require('../../middleware/adminAuth');
const socketInit = require('../../config/socket');

// GET /api/admin/customers
router.get('/', adminAuth, async (req, res) => {
    try {
        const { filter = 'all', page = 1, limit = 25, q = '', sort = 'createdAt:desc' } = req.query;
        const pageNum = Math.max(1, parseInt(page, 10));
        const limitNum = Math.max(1, parseInt(limit, 10));
        const skip = (pageNum - 1) * limitNum;

        // Build query
        const query = {};
        if (q) {
            query.$or = [
                { email: new RegExp(q, 'i') },
                { name: new RegExp(q, 'i') }
            ];
        }

        // Handle filters
        if (filter === 'logged_in') {
            query.googleId = { $exists: true };
        } else if (filter === 'guest') {
            query.googleId = { $exists: false };
        }

        // Parse sort
        const [sortField, sortOrder] = sort.split(':');
        const sortOptions = {
            [sortField]: sortOrder === 'desc' ? -1 : 1
        };

        const [customers, total] = await Promise.all([
            User.find(query)
                .sort(sortOptions)
                .skip(skip)
                .limit(limitNum)
                .select('-password'),
            User.countDocuments(query)
        ]);

        res.json({
            data: customers,
            meta: {
                page: pageNum,
                limit: limitNum,
                total,
                pages: Math.ceil(total / limitNum)
            }
        });
    } catch (error) {
        console.error('Error fetching customers:', error);
        res.status(500).json({ error: 'Failed to fetch customers' });
    }
});

// DELETE /api/admin/customers/:id - Delete a customer
router.delete('/:id', adminAuth, async (req, res) => {
    try {
        const { id } = req.params;

        // Validate ID format
        if (!id.match(/^[0-9a-fA-F]{24}$/)) {
            return res.status(400).json({ error: 'Invalid customer ID' });
        }

        // Find and delete the user
        const user = await User.findByIdAndDelete(id);

        if (!user) {
            return res.status(404).json({ error: 'Customer not found' });
        }

        console.log(`[ADMIN] Customer deleted: ${user.email} (${user._id})`);

        // Emit socket event to logout all sessions of this user if connected
        try {
            const io = socketInit.getIO();
            if (io) {
                // Broadcast logout event for this user with proper ID format
                io.emit('user:deleted', {
                    userId: id.toString(),
                    email: user.email,
                    message: 'Your account has been deleted by administrator'
                });
                console.log(`[ADMIN] Socket event sent for user deletion: ${user.email}`);
            }
        } catch (e) {
            console.error('Error emitting socket event for user deletion:', e);
        }

        // Log activity
        try {
            const { logActivity } = require('../../services/activityLogger');
            logActivity('admin', req.user._id, 'customer_deleted', { 
                deletedUserId: id, 
                deletedEmail: user.email,
                ip: req.ip 
            });
        } catch (e) {
            console.error('Failed to log deletion activity:', e);
        }

        res.json({
            message: 'Customer deleted successfully',
            deletedCustomer: {
                id: user._id,
                email: user.email,
                name: user.name
            }
        });
    } catch (error) {
        console.error('Error deleting customer:', error);
        res.status(500).json({ error: 'Failed to delete customer' });
    }
});

module.exports = router;