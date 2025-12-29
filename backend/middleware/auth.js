const jwt = require('jsonwebtoken');
const User = require('../models/mongodb/User');

const auth = async (req, res, next) => {
    try {
        console.log('\n=== AUTH MIDDLEWARE START ===');
        console.log('URL:', req.path);
        console.log('Authorization header:', req.header('Authorization') ? req.header('Authorization').substring(0, 30) + '...' : 'NOT SET');
        console.log('Cookies received:', req.cookies ? Object.keys(req.cookies) : 'NO COOKIES');
        console.log('Token cookie:', req.cookies?.token ? req.cookies.token.substring(0, 30) + '...' : 'NOT SET');
        
        const token = req.header('Authorization')?.replace('Bearer ', '') || 
                     req.cookies.token;

        if (!token) {
            console.log('❌ NO TOKEN FOUND - Returning 401');
            console.log('=== AUTH MIDDLEWARE END ===\n');
            throw new Error('Authentication required');
        }

        console.log('✓ Token found, verifying JWT...');
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        console.log('✓ JWT verified, user ID:', decoded.id);
        
        const user = await User.findById(decoded.id);

        if (!user) {
            console.log('❌ USER NOT FOUND in database for ID:', decoded.id);
            console.log('=== AUTH MIDDLEWARE END ===\n');
            throw new Error('User not found');
        }

        console.log('✓ User found:', user.email);
        // Add user info to request
        req.user = user;
        req.token = token;
        console.log('✓ Auth successful - calling next()');
        console.log('=== AUTH MIDDLEWARE END ===\n');
        next();
    } catch (error) {
        console.error('❌ Auth error:', error.message);
        console.log('=== AUTH MIDDLEWARE END ===\n');
        res.status(401).json({ message: 'Please authenticate' });
    }
};

module.exports = auth;
