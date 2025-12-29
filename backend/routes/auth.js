const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const passport = require('passport');
const crypto = require('crypto');
const fs = require('fs');
const GoogleStrategy = require('passport-google-oauth20').Strategy;
const User = require('../models/mongodb/User');
const auth = require('../middleware/auth');
const { upload, validateImageFile } = require('../middleware/imageUpload');
const imageService = require('../services/imageService');
const passwordResetService = require('../services/passwordResetService');
const router = express.Router();

// Configure Google Strategy
passport.use(new GoogleStrategy({
    clientID: process.env.GOOGLE_CLIENT_ID,
    clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    callbackURL: process.env.GOOGLE_CALLBACK_URL || "http://localhost:5000/api/auth/google/callback",
    proxy: true
}, async (accessToken, refreshToken, profile, done) => {
    try {
        // Log verification step (masking sensitive bits)
        const maskedEmail = (profile.emails?.[0]?.value || '').replace(/(.{2})(.*)(@.*)/, '$1***$3');
        console.log(`[AUTH] Strategy verify - ${new Date().toISOString()} - profile.id=${profile.id} - email=${maskedEmail}`);
        try { require('fs').appendFileSync('logs/oauth-debug.log', `[AUTH] Strategy verify - ${new Date().toISOString()} - profile.id=${profile.id} - email=${maskedEmail}\n`); } catch(e){/* ignore */}

        let user = await User.findOne({ email: profile.emails[0].value });
        
        if (!user) {
            console.log(`[AUTH] Strategy verify - creating user for ${maskedEmail}`);
            try { require('fs').appendFileSync('logs/oauth-debug.log', `[AUTH] Strategy verify - creating user for ${maskedEmail}\n`); } catch(e){/* ignore */}
            // Create new user if doesn't exist
            user = await User.create({
                email: profile.emails[0].value,
                name: profile.displayName,
                profilePhoto: profile.photos[0].value,
                googleId: profile.id,
                username: null, // Explicitly set username to null
                password: await bcrypt.hash(crypto.randomBytes(16).toString('hex'), 8)
            });
        } else if (!user.googleId) {
            console.log(`[AUTH] Strategy verify - linking googleId for ${maskedEmail}`);
            try { require('fs').appendFileSync('logs/oauth-debug.log', `[AUTH] Strategy verify - linking googleId for ${maskedEmail}\n`); } catch(e){/* ignore */}
            // Link Google account to existing user
            user.googleId = profile.id;
            user.profilePhoto = profile.photos[0].value;
            await user.save();
        }
        
        console.log(`[AUTH] Strategy verify - done - user.id=${user._id}`);
        try { require('fs').appendFileSync('logs/oauth-debug.log', `[AUTH] Strategy verify - done - user.id=${user._id}\n`); } catch(e){/* ignore */}
        done(null, user);
    } catch (error) {
        done(error);
    }
}));

// Google Auth (log entry for live debugging)
router.get('/google', (req, res, next) => {
    const msg = `[AUTH] Google OAuth initiate - ${new Date().toISOString()} - ip=${req.ip} - headers=${JSON.stringify({ host: req.headers.host, referer: req.headers.referer }).slice(0,200)}`;
    console.log(msg);
    try { fs.appendFileSync('logs/oauth-debug.log', msg + '\n'); } catch (e) { /* ignore */ }

    // Persist desired frontend redirect location in session. Frontend may pass
    // 'redirectTo' as a full URL (origin + path). Validate origin and store only
    // allowed origins to prevent open-redirect vulnerabilities.
    try {
        const allowedOrigins = new Set([
            process.env.FRONTEND_URL || 'http://localhost:3001',
            'http://localhost:3000',
            'http://localhost:3001',
            'http://localhost:3002'
        ]);

        const requested = req.query.redirectTo;
        if (requested) {
            const requestedOrigin = new URL(requested).origin;
            if (allowedOrigins.has(requestedOrigin)) {
                req.session = req.session || {};
                req.session.oauthRedirect = requested; // store full URL
                console.log(`[AUTH] saved oauthRedirect in session: ${requested}`);
                try { fs.appendFileSync('logs/oauth-debug.log', `[AUTH] saved oauthRedirect in session: ${requested}\n`); } catch(e){};
            } else {
                console.log(`[AUTH] redirectTo origin not allowed: ${requestedOrigin}`);
            }
        }
    } catch (e) {
        // ignore parsing errors
    }

    next();
}, passport.authenticate('google', { scope: ['profile', 'email'] }));

// Update user profile with optional photo upload
router.put('/profile', auth, upload.single('profilePhoto'), async (req, res) => {
    try {
        const allowedUpdates = ['name', 'phone', 'address'];
        const updates = {};
        
        // Filter only allowed text fields
        Object.keys(req.body).forEach(key => {
            if (allowedUpdates.includes(key) && req.body[key]) {
                updates[key] = req.body[key];
            }
        });

        // Handle profile photo upload if provided
        if (req.file) {
            try {
                const uploadResult = await imageService.uploadImageToCloudinary(
                    req.file.buffer,
                    `user_profile_${req.user._id}`
                );
                updates.profilePhoto = uploadResult.url;
            } catch (uploadError) {
                console.error('Image upload failed:', uploadError);
                return res.status(400).json({ 
                    message: 'Failed to upload image',
                    error: uploadError.message 
                });
            }
        }

        // Update user
        const user = await User.findByIdAndUpdate(
            req.user._id,
            updates,
            { new: true, runValidators: true }
        );

        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        res.json({ 
            user: {
                id: user._id,
                email: user.email,
                name: user.name,
                phone: user.phone,
                address: user.address,
                profilePhoto: user.profilePhoto
            }
        });
    } catch (error) {
        console.error('Profile update error:', error);
        res.status(400).json({ message: 'Failed to update profile', error: error.message });
    }
});

// Google Auth Callback
router.get('/google/callback', (req, res, next) => {
    // Mask the auth code for safety
    const maskedQuery = Object.assign({}, req.query);
    if (maskedQuery.code) maskedQuery.code = `${maskedQuery.code.toString().slice(0,6)}...`;
    const msg = `[AUTH] Google OAuth callback received - ${new Date().toISOString()} - ip=${req.ip} - query=${JSON.stringify(maskedQuery).slice(0,400)}`;
    console.log(msg);
    try { fs.appendFileSync('logs/oauth-debug.log', msg + '\n'); } catch (e) { /* ignore */ }
    next();
}, passport.authenticate('google', {
    failureRedirect: `${process.env.FRONTEND_URL || 'http://localhost:3001'}/login`,
    session: false
}), (req, res) => {
    // On success, generate token and redirect to frontend home page
    const token = generateToken(req.user);
    // Determine redirect target safely: prefer configured FRONTEND_URL, otherwise
    // fall back to the request referer origin if it matches allowed hosts (helps when
    // dev server runs on 3000 vs 3001).
    const allowedOrigins = new Set([
        process.env.FRONTEND_URL || 'http://localhost:3001',
        'http://localhost:3000',
        'http://localhost:3001',
        'http://localhost:3002'
    ]);

    // Prefer a redirect saved in session (set by /google) — this contains the
    // exact frontend URL (origin + path). Fall back to referer origin only if
    // session does not provide a redirect.
    let frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3001';

    try {
        if (req.session && req.session.oauthRedirect) {
            // Validate origin for safety
            const savedOrigin = new URL(req.session.oauthRedirect).origin;
            if (allowedOrigins.has(savedOrigin)) {
                frontendUrl = req.session.oauthRedirect; // full URL (origin + path)
                console.log(`[AUTH] using session.oauthRedirect -> ${frontendUrl}`);
                try { fs.appendFileSync('logs/oauth-debug.log', `[AUTH] using session.oauthRedirect -> ${frontendUrl}\n`); } catch(e){}
            }
            // clear after use
            try { delete req.session.oauthRedirect; } catch(e) {}
        } else {
            const ref = req.get('referer');
            if (ref) {
                const refOrigin = new URL(ref).origin;
                if (allowedOrigins.has(refOrigin)) {
                    frontendUrl = refOrigin;
                }
            }
        }
    } catch (e) {
        // ignore parsing issues and fallback to configured FRONTEND_URL
    }
    // Log redirect target (no token content) for live debugging
    const redirectMsg = `[AUTH] redirect -> ${frontendUrl}/?token=[REDACTED]&user=[REDACTED] - ${new Date().toISOString()} (referer=${req.get('referer')})`;
    console.log(redirectMsg);
    try { require('fs').appendFileSync('logs/oauth-debug.log', redirectMsg + '\n'); } catch (e) { /* ignore */ }
    // Build redirect destination without introducing double-slashes
    const userPart = `user=${encodeURIComponent(JSON.stringify(req.user))}`;
    const tokenPart = `token=${token}`;
    const sep = frontendUrl.endsWith('/') ? '?' : '/?';
    const redirectDestination = `${frontendUrl}${sep}${tokenPart}&${userPart}`;
    const redirectMsg2 = `[AUTH] redirectDest -> ${redirectDestination} - ${new Date().toISOString()}`;
    console.log(redirectMsg2);
    try { require('fs').appendFileSync('logs/oauth-debug.log', redirectMsg2 + '\n'); } catch (e) { /* ignore */ }
    // Redirect: Absolute URL to frontend with token & user
    res.redirect(redirectDestination);
});

// Helper to generate JWT token
const generateToken = (user) => {
    return jwt.sign(
        { id: user._id },
        process.env.JWT_SECRET,
        { expiresIn: '7d' }
    );
};

// Manual Registration
router.post('/register', async (req, res) => {
    try {
        const { email, password, name, username } = req.body;

        console.log('=== REGISTRATION REQUEST ===');
        console.log('Email:', email);
        console.log('Name:', name);
        console.log('Password length:', password?.length);

        // Validate input
        if (!email || !password) {
            console.log('Missing email or password');
            return res.status(400).json({ message: 'Email and password are required' });
        }

        // Validate email format
        const emailRegex = /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/;
        if (!emailRegex.test(email)) {
            console.log('Invalid email format:', email);
            return res.status(400).json({ message: 'Please enter a valid email address' });
        }

        // Validate password length
        if (password.length < 6) {
            console.log('Password too short');
            return res.status(400).json({ message: 'Password must be at least 6 characters long' });
        }

        // Check if user exists
        const existingUser = await User.findOne({ email: email.toLowerCase() });
        if (existingUser) {
            console.log('User already exists:', email);
            return res.status(400).json({ message: 'Email already registered' });
        }

        // Use username or name, fallback to email prefix
        const displayName = username || name || email.split('@')[0];

        // Hash password
        let hashedPassword;
        try {
            hashedPassword = await bcrypt.hash(password, 8);
            console.log('Password hashed successfully');
        } catch (hashError) {
            console.error('Password hashing error:', hashError);
            return res.status(500).json({ message: 'Error processing password' });
        }

        // Create user
        let user;
        try {
            user = await User.create({
                email: email.toLowerCase(),
                password: hashedPassword,
                name: displayName
            });
            console.log('User created successfully:', { id: user._id, email: user.email, name: user.name });
        } catch (createError) {
            console.error('User creation error:', createError);
            
            // Handle specific MongoDB errors
            if (createError.code === 11000) {
                console.log('Duplicate key error - email already exists');
                return res.status(400).json({ message: 'Email already registered' });
            }
            if (createError.name === 'ValidationError') {
                const messages = Object.values(createError.errors).map(err => err.message);
                console.log('Validation error:', messages);
                return res.status(400).json({ message: messages.join(', ') });
            }
            
            console.log('Unknown creation error');
            return res.status(500).json({ message: 'Failed to create user account' });
        }

        // Generate token
        const token = generateToken(user);
        console.log('Token generated');

        // Set HTTP-only cookie
        res.cookie('token', token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'lax',
            maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days
        });

        // Log user registration activity
        try {
            const { logActivity } = require('../services/activityLogger');
            await logActivity('user', user._id, 'user_registered', { ip: req.ip });
        } catch (e) {
            console.error('Failed to write registration activity', e);
        }

        const responseData = {
            user: {
                id: user._id,
                email: user.email,
                name: user.name,
                profilePhoto: user.profilePhoto
            },
            token
        };

        console.log('Sending response:', { hasUser: !!responseData.user, hasToken: !!responseData.token });
        res.status(201).json(responseData);
    } catch (error) {
        console.error('Registration error:', error);
        res.status(500).json({ message: 'An error occurred during registration. Please try again.' });
    }
});

// Manual Login
router.post('/login', async (req, res) => {
    try {
        const { email, password } = req.body;

        // Validate input
        if (!email || !password) {
            return res.status(400).json({ message: 'Email and password are required' });
        }

        // Find user
        let user;
        try {
            user = await User.findOne({ email: email.toLowerCase() });
        } catch (findError) {
            console.error('User lookup error:', findError);
            return res.status(500).json({ message: 'Error looking up user' });
        }

        if (!user) {
            return res.status(401).json({ message: 'Invalid credentials' });
        }

        // Check if user has a password (manual auth account)
        if (!user.password) {
            return res.status(401).json({ message: 'Please use Google Sign-In or reset your password' });
        }

        // Check password
        let isValidPassword;
        try {
            isValidPassword = await bcrypt.compare(password, user.password);
        } catch (compareError) {
            console.error('Password comparison error:', compareError);
            return res.status(500).json({ message: 'Error verifying credentials' });
        }

        if (!isValidPassword) {
            return res.status(401).json({ message: 'Invalid credentials' });
        }

        // Generate token
        const token = generateToken(user);

        // Set HTTP-only cookie
        res.cookie('token', token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'lax',
            maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days
        });

        // Log user login activity
        try {
            const { logActivity } = require('../services/activityLogger');
            await logActivity('user', user._id, 'user_login', { ip: req.ip });
            // Also log this as a user visit for traffic metrics
            await logActivity('user', user._id, 'user_visit', { ip: req.ip, loginEvent: true });
        } catch (e) {
            console.error('Failed to write login activity', e);
        }

        res.json({
            user: {
                id: user._id,
                email: user.email,
                name: user.name,
                profilePhoto: user.profilePhoto
            },
            token
        });
    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({ message: 'An error occurred during login. Please try again.' });
    }
});

// Check session
router.get('/session', auth, async (req, res) => {
    try {
        console.log('=== SESSION CHECK ===');
        console.log('User ID:', req.user._id);
        console.log('User email:', req.user.email);
        
        const responseData = {
            user: {
                id: req.user._id,
                email: req.user.email,
                name: req.user.name,
                profilePhoto: req.user.profilePhoto
            },
            token: req.token
        };
        
        console.log('Sending session response:', { hasUser: !!responseData.user, hasToken: !!responseData.token });
        res.json(responseData);
    } catch (error) {
        console.error('Session check error:', error);
        res.status(401).json({ message: 'Invalid session' });
    }
});

// Logout
router.post('/logout', auth, async (req, res) => {
    try {
        // Verify user exists before logout
        if (!req.user) {
            return res.status(401).json({ message: 'Not authenticated' });
        }

        // Clear the cookie
        res.clearCookie('token');
        
        // Log logout activity
        try {
            const { logActivity } = require('../services/activityLogger');
            await logActivity('user', req.user._id, 'user_logout', { ip: req.ip });
        } catch (e) {
            console.error('Failed to log logout activity', e);
        }

        res.json({ 
            success: true,
            message: 'Logged out successfully' 
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// Request password reset
router.post('/forgot-password', async (req, res) => {
    const { email } = req.body;
    try {
        if (!email) {
            return res.status(400).json({ message: 'Email is required' });
        }

        const result = await passwordResetService.requestReset(email);
        
        // Always return success for security (don't reveal if email exists)
        res.json({ 
            success: true,
            message: 'If the email exists, a reset link has been sent'
        });
    } catch (err) {
        console.error('Forgot password error:', err);
        res.status(500).json({ message: 'Failed to process request', error: err.message });
    }
});

// Verify reset token
router.post('/verify-reset-token', async (req, res) => {
    const { token } = req.body;
    try {
        if (!token) {
            return res.status(400).json({ message: 'Token is required' });
        }

        const result = passwordResetService.verifyResetToken(token);
        
        if (result.valid) {
            res.json({ 
                success: true,
                message: 'Token is valid',
                email: result.email
            });
        } else {
            res.status(400).json({ 
                success: false,
                message: result.message 
            });
        }
    } catch (err) {
        res.status(500).json({ message: 'Token verification failed', error: err.message });
    }
});

// Reset password with token
router.post('/reset-password', async (req, res) => {
    const { token, password, confirmPassword } = req.body;
    try {
        if (!token) {
            return res.status(400).json({ message: 'Token is required' });
        }

        if (!password) {
            return res.status(400).json({ message: 'Password is required' });
        }

        if (password !== confirmPassword) {
            return res.status(400).json({ message: 'Passwords do not match' });
        }

        if (password.length < 6) {
            return res.status(400).json({ message: 'Password must be at least 6 characters' });
        }

        const result = await passwordResetService.resetPassword(token, password);
        
        if (result.success) {
            res.json({ 
                success: true,
                message: result.message
            });
        } else {
            res.status(400).json({ 
                success: false,
                message: result.message 
            });
        }
    } catch (err) {
        console.error('Reset password error:', err);
        res.status(500).json({ message: 'Failed to reset password', error: err.message });
    }
});

module.exports = router;
