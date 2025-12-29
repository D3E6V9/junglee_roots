const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const fs = require('fs');
const passport = require('passport');
const User = require('../models/mongodb/User');

// Admin Login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    
    // Find user by email
    const user = await User.findOne({ email });
    console.log('Found user:', { 
      email: user?.email, 
      role: user?.role,
      isAdmin: user?.isAdmin,
      hasPassword: !!user?.password 
    });
    
    if (!user) {
      return res.status(401).json({ message: 'Invalid credentials - User not found' });
    }

    // Check if password exists
    if (!user.password) {
      console.error('User password is undefined or null');
      return res.status(500).json({ message: 'Account setup incomplete' });
    }

    // Verify password
    try {
      const isMatch = await bcrypt.compare(password, user.password);
      console.log('Password comparison result:', isMatch, 'for user:', email);
      
      if (!isMatch) {
        return res.status(401).json({ message: 'Invalid credentials - Password mismatch' });
      }
    } catch (error) {
      console.error('Password comparison error:', error);
      return res.status(500).json({ message: 'Error verifying credentials' });
    }

    // Check if user is admin - allow if:
    // 1. User role is 'admin', OR
    // 2. User has isAdmin flag set to true, OR
    // 3. User is the first/initial user (auto-promote to admin)
    const isUserAdmin = user.role === 'admin' || user.isAdmin === true;
    const userCount = await User.countDocuments();
    const isFirstUser = userCount === 1;
    
    console.log('Admin check - role:', user.role, 'isAdmin flag:', user.isAdmin, 'isFirstUser:', isFirstUser);
    
    if (!isUserAdmin && !isFirstUser) {
      return res.status(403).json({ message: 'Admin access required' });
    }

    // If first user, automatically promote to admin
    if (!isUserAdmin && isFirstUser) {
      console.log('Promoting first user to admin:', email);
      user.role = 'admin';
      user.isAdmin = true;
      await user.save();
    }

    // Generate token with isAdmin flag set to true
    const token = jwt.sign(
      { id: user._id, isAdmin: true, email: user.email },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    // Return user data and token
    // Log admin login activity
    try {
      const { logActivity } = require('../services/activityLogger');
      logActivity('admin', user._id, 'admin_login', { ip: req.ip });
    } catch (e) {
      console.error('Failed to write login activity', e);
    }

    res.json({ token, user: { id: user._id, email: user.email, name: user.name, role: user.role, isAdmin: true } });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get current admin info (verify token and return admin data)
router.get('/me', async (req, res) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ message: 'No token provided' });
    }

    const token = authHeader.substring(7);
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Find admin user
    const user = await User.findById(decoded.id);
    if (!user) {
      return res.status(404).json({ message: 'Admin not found' });
    }

    if (user.role !== 'admin') {
      return res.status(403).json({ message: 'Not an admin' });
    }

    res.json({ 
      id: user._id, 
      email: user.email, 
      name: user.name, 
      role: user.role,
      token 
    });
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({ message: 'Token expired' });
    }
    console.error('Error fetching admin info:', error);
    res.status(401).json({ message: 'Invalid token' });
  }
});

// Create initial admin user
router.post('/setup', async (req, res) => {
  try {
    // Check if admin already exists
    const adminExists = await User.findOne({ role: 'admin' });
    if (adminExists) {
      return res.status(400).json({ message: 'Admin already exists' });
    }

    // Create admin user
    const password = process.env.ADMIN_INITIAL_PASSWORD || 'admin123';
    const salt = await bcrypt.genSalt(10);
    const hash = await bcrypt.hash(password, salt);

    const admin = new User({
      email: 'admin@bonsai.com',
      name: 'Admin',
      password: hash,
      role: 'admin'
    });

    await admin.save();
    res.status(201).json({ message: 'Admin user created successfully' });
  } catch (error) {
    console.error('Admin setup error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Admin Google OAuth Initiation
router.get('/google', (req, res, next) => {
  const msg = `[ADMIN AUTH] Google OAuth initiate - ${new Date().toISOString()} - ip=${req.ip} - headers=${JSON.stringify({ host: req.headers.host, referer: req.headers.referer }).slice(0,200)}`;
  console.log(msg);
  try { fs.appendFileSync('logs/oauth-debug.log', msg + '\n'); } catch (e) { /* ignore */ }

  // Persist desired frontend redirect location in session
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
        req.session.adminOauthRedirect = requested;
        console.log(`[ADMIN AUTH] saved adminOauthRedirect in session: ${requested}`);
        try { fs.appendFileSync('logs/oauth-debug.log', `[ADMIN AUTH] saved adminOauthRedirect in session: ${requested}\n`); } catch(e){};
      } else {
        console.log(`[ADMIN AUTH] redirectTo origin not allowed: ${requestedOrigin}`);
      }
    }
  } catch (e) {
    console.error('[ADMIN AUTH] Error parsing redirect URL:', e);
  }

  next();
}, passport.authenticate('google-admin', { scope: ['profile', 'email'] }));

// Admin Google OAuth Callback
router.get('/google/callback', (req, res, next) => {
  console.log('[ADMIN AUTH] ========== CALLBACK ROUTE HIT ==========');
  console.log('[ADMIN AUTH] Full URL:', req.originalUrl);
  console.log('[ADMIN AUTH] Query params:', JSON.stringify(req.query));
  console.log('[ADMIN AUTH] Expected callback:', process.env.GOOGLE_ADMIN_CALLBACK_URL || "http://localhost:5000/api/admin/google/callback");
  
  // Mask the auth code for safety
  const maskedQuery = Object.assign({}, req.query);
  if (maskedQuery.code) maskedQuery.code = `${maskedQuery.code.toString().slice(0,6)}...`;
  const msg = `[ADMIN AUTH] Google OAuth callback received - ${new Date().toISOString()} - ip=${req.ip} - query=${JSON.stringify(maskedQuery).slice(0,400)}`;
  console.log(msg);
  try { fs.appendFileSync('logs/oauth-debug.log', msg + '\n'); } catch (e) { /* ignore */ }
  next();
}, passport.authenticate('google-admin', { failureRedirect: '/api/admin/login?error=auth_failed' }), async (req, res) => {
  try {
    const user = req.user;
    
    if (!user) {
      const msg = '[ADMIN AUTH] Google callback - user not authenticated';
      console.error(msg);
      try { fs.appendFileSync('logs/oauth-debug.log', msg + '\n'); } catch(e){};
      const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3001';
      return res.redirect(`${frontendUrl}/admin/login?error=auth_failed`);
    }

    // Check if user is an admin
    let isAdmin = user.role === 'admin' || user.isAdmin === true;
    const userCount = await User.countDocuments();
    const isFirstUser = userCount === 1;

    // Promote first user to admin if needed
    if (!isAdmin && isFirstUser) {
      console.log(`[ADMIN AUTH] Promoting first OAuth user to admin: ${user.email}`);
      user.role = 'admin';
      user.isAdmin = true;
      await user.save();
      isAdmin = true; // Update the flag after promotion
    }

    // Check if user is actually an admin after potential promotion
    if (!isAdmin) {
      const msg = `[ADMIN AUTH] Non-admin user attempted Google OAuth login: ${user.email}`;
      console.error(msg);
      try { fs.appendFileSync('logs/oauth-debug.log', msg + '\n'); } catch(e){};
      const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3001';
      return res.redirect(`${frontendUrl}/admin/login?error=not_admin`);
    }

    // Generate JWT token
    const token = jwt.sign(
      { id: user._id, isAdmin: true, email: user.email },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    // Log admin login activity
    try {
      const { logActivity } = require('../services/activityLogger');
      logActivity('admin', user._id, 'admin_google_login', { ip: req.ip });
    } catch (e) {
      console.error('Failed to write login activity', e);
    }

    // Get redirect URL from session or default to frontend admin URL
    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3001';
    let redirectUrl = (req.session && req.session.adminOauthRedirect) || `${frontendUrl}/admin`;
    
    // If redirectUrl doesn't include the frontend URL, prepend it
    if (!redirectUrl.includes('http')) {
      redirectUrl = `${frontendUrl}${redirectUrl}`;
    }
    
    // Clear the session redirect
    if (req.session) {
      req.session.adminOauthRedirect = null;
    }

    // Construct the redirect URL with token
    const separator = redirectUrl.includes('?') ? '&' : '?';
    const finalRedirectUrl = `${redirectUrl}${separator}token=${encodeURIComponent(token)}`;

    console.log(`[ADMIN AUTH] Redirecting admin to: ${finalRedirectUrl}`);
    try { fs.appendFileSync('logs/oauth-debug.log', `[ADMIN AUTH] Redirecting admin to: ${finalRedirectUrl}\n`); } catch(e){};

    // Store token in frontend-accessible way and redirect
    res.redirect(finalRedirectUrl);
  } catch (error) {
    console.error('[ADMIN AUTH] Google callback error:', error);
    try { fs.appendFileSync('logs/oauth-debug.log', `[ADMIN AUTH] Google callback error: ${error.message}\n`); } catch(e){};
    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3001';
    res.redirect(`${frontendUrl}/admin/login?error=server_error`);
  }
});

// Test Email Configuration (for debugging)
router.post('/test-email', async (req, res) => {
  try {
    const { email } = req.body;
    
    if (!email) {
      return res.status(400).json({ error: 'Email is required' });
    }

    console.log('\n🧪 Testing email configuration...');
    console.log('Attempting to send test email to:', email);
    
    // Check environment variables
    if (!process.env.EMAIL_USER) {
      console.error('❌ EMAIL_USER not set in .env');
      return res.status(400).json({ error: 'EMAIL_USER not configured' });
    }
    if (!process.env.EMAIL_PASSWORD) {
      console.error('❌ EMAIL_PASSWORD not set in .env');
      return res.status(400).json({ error: 'EMAIL_PASSWORD not configured' });
    }

    const { sendPasswordResetEmail } = require('../utils/emailService');
    const testUrl = `${process.env.FRONTEND_URL || 'http://localhost:3001'}/admin/reset-password?token=test-token-12345`;
    
    await sendPasswordResetEmail(email, 'test-token', testUrl);
    
    console.log('✅ Test email sent successfully!');
    res.json({ 
      success: true,
      message: 'Test email sent successfully. Check inbox.'
    });
  } catch (error) {
    console.error('❌ Test email failed:', error.message);
    res.status(500).json({ 
      success: false,
      error: error.message,
      hint: 'Check EMAIL_USER and EMAIL_PASSWORD in .env file'
    });
  }
});

// Forgot Password - Send reset email
router.post('/forgot-password', async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({ error: 'Email is required' });
    }

    // Find user by email
    const user = await User.findOne({ email, role: 'admin' });
    if (!user) {
      // Don't reveal if user exists (security best practice)
      return res.json({ message: 'If an admin account exists with this email, a reset link has been sent' });
    }

    // Generate reset token (valid for 1 hour)
    const resetToken = jwt.sign(
      { id: user._id, type: 'password_reset' },
      process.env.JWT_SECRET,
      { expiresIn: '1h' }
    );

    // Save reset token to user
    user.passwordResetToken = resetToken;
    user.passwordResetExpires = new Date(Date.now() + 3600000); // 1 hour
    await user.save();

    // Send reset email
    const resetUrl = `${process.env.FRONTEND_URL || 'http://localhost:3001'}/admin/reset-password?token=${resetToken}`;
    try {
      const { sendPasswordResetEmail } = require('../utils/emailService');
      await sendPasswordResetEmail(email, resetToken, resetUrl);
      console.log('✅ Password reset email sent successfully to:', email);
    } catch (emailError) {
      console.error('❌ Email send error:', emailError.message);
      // Log the error but still allow reset if email fails
      // User can still use the token if they have it
      console.warn('⚠️  Email failed but reset token saved. User can retry or contact support.');
    }

    res.json({ message: 'Password reset link sent to email' });
  } catch (error) {
    console.error('❌ Forgot password error:', error.message);
    console.error('Stack:', error.stack);
    res.status(500).json({ error: 'Failed to send reset email. Please check email configuration.' });
  }
});

// Reset Password - Verify token and reset password
router.post('/reset-password', async (req, res) => {
  try {
    const { token, newPassword } = req.body;

    if (!token || !newPassword) {
      return res.status(400).json({ error: 'Token and new password are required' });
    }

    // Verify token
    let decoded;
    try {
      decoded = jwt.verify(token, process.env.JWT_SECRET);
    } catch (error) {
      return res.status(400).json({ error: 'Invalid or expired reset token' });
    }

    if (decoded.type !== 'password_reset') {
      return res.status(400).json({ error: 'Invalid token type' });
    }

    // Find user and check reset token
    const user = await User.findById(decoded.id);
    if (!user || user.passwordResetToken !== token) {
      return res.status(400).json({ error: 'Invalid reset token' });
    }

    // Check if token has expired
    if (user.passwordResetExpires < new Date()) {
      return res.status(400).json({ error: 'Reset token has expired' });
    }

    // Validate password strength
    if (newPassword.length < 8) {
      return res.status(400).json({ error: 'Password must be at least 8 characters long' });
    }

    // Hash new password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(newPassword, salt);

    // Update password and clear reset token
    user.password = hashedPassword;
    user.passwordResetToken = null;
    user.passwordResetExpires = null;
    await user.save();

    res.json({ message: 'Password reset successfully' });
  } catch (error) {
    console.error('Reset password error:', error);
    res.status(500).json({ error: 'Failed to reset password' });
  }
});

// Change Password - For authenticated admins
router.post('/change-password', async (req, res) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'No token provided' });
    }

    const token = authHeader.substring(7);
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Find user
    const user = await User.findById(decoded.id);
    if (!user || user.role !== 'admin') {
      return res.status(403).json({ error: 'Admin access required' });
    }

    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({ error: 'Current password and new password are required' });
    }

    // Verify current password
    const isMatch = await bcrypt.compare(currentPassword, user.password);
    if (!isMatch) {
      return res.status(401).json({ error: 'Current password is incorrect' });
    }

    // Validate new password
    if (newPassword.length < 8) {
      return res.status(400).json({ error: 'New password must be at least 8 characters long' });
    }

    // Check if new password is same as current
    const isSame = await bcrypt.compare(newPassword, user.password);
    if (isSame) {
      return res.status(400).json({ error: 'New password cannot be the same as current password' });
    }

    // Hash new password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(newPassword, salt);

    // Update password
    user.password = hashedPassword;
    await user.save();

    // Send confirmation email
    try {
      const { sendPasswordChangedEmail } = require('../utils/emailService');
      await sendPasswordChangedEmail(user.email);
    } catch (emailError) {
      console.error('Failed to send password changed email:', emailError);
    }

    // Log activity
    try {
      const { logActivity } = require('../services/activityLogger');
      logActivity('admin', user._id, 'admin_password_changed', { ip: req.ip });
    } catch (e) {
      console.error('Failed to log activity:', e);
    }

    res.json({ message: 'Password changed successfully' });
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({ error: 'Token expired' });
    }
    console.error('Change password error:', error);
    res.status(500).json({ error: 'Failed to change password' });
  }
});

// Create Admin - Super admin only or first time setup
router.post('/create-admin', async (req, res) => {
  let newAdmin = null;
  try {
    const { email, name } = req.body;

    if (!email || !name) {
      return res.status(400).json({ error: 'Email and name are required' });
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({ error: 'Please enter a valid email address' });
    }

    // Check if admin already exists
    const adminCount = await User.countDocuments({ role: 'admin' });
    
    // Check authorization - only existing admins can create new admins
    const authHeader = req.headers.authorization;
    if (adminCount > 0) {
      if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({ error: 'Unauthorized - Admin authorization required' });
      }

      const token = authHeader.substring(7);
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const requester = await User.findById(decoded.id);
      
      if (!requester || requester.role !== 'admin') {
        return res.status(403).json({ error: 'Only admins can create other admins' });
      }
    }

    // Check if email already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ error: 'Email already exists' });
    }

    // Generate temporary password
    const tempPassword = Math.random().toString(36).slice(-12) + 'A1!';

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(tempPassword, salt);

    // Generate email verification token (valid for 24 hours)
    const verificationToken = jwt.sign(
      { email, type: 'email_verification' },
      process.env.JWT_SECRET,
      { expiresIn: '24h' }
    );

    // Create admin user
    newAdmin = new User({
      email,
      name,
      password: hashedPassword,
      role: 'admin',
      isAdmin: true,
      emailVerified: false,
      emailVerificationToken: verificationToken,
      emailVerificationExpires: new Date(Date.now() + 24 * 60 * 60 * 1000) // 24 hours
    });

    await newAdmin.save();
    console.log(`📝 Admin document created in database for: ${email}`);

    // Send welcome email with temporary password and verification link
    let emailSent = false;
    try {
      const { sendWelcomeEmail } = require('../utils/emailService');
      await sendWelcomeEmail(email, tempPassword, verificationToken);
      emailSent = true;
      console.log(`✅ Admin created: ${email} - Welcome email sent successfully`);
    } catch (emailError) {
      console.error('⚠️ Failed to send welcome email for admin:', email);
      console.error('Email error details:', emailError.message);
      // Don't fail the request if email fails - admin is created
      // Just log the error for debugging
    }

    // Log activity if requester exists
    if (authHeader) {
      try {
        const token = authHeader.substring(7);
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const { logActivity } = require('../services/activityLogger');
        logActivity('admin', decoded.id, 'admin_created', { newAdminEmail: email, ip: req.ip });
      } catch (e) {
        console.error('Failed to log activity:', e);
      }
    }

    res.status(201).json({ 
      message: emailSent 
        ? 'Admin created successfully. Welcome email sent with temporary password.'
        : 'Admin created successfully. Note: Email could not be sent. Use the temporary password below to log in.',
      tempPassword: tempPassword,
      emailSent: emailSent,
      admin: { 
        email, 
        name, 
        id: newAdmin._id,
        emailVerified: false,
        createdAt: newAdmin.createdAt
      }
    });
  } catch (error) {
    // If admin was created but something else failed, notify user
    if (newAdmin && newAdmin._id) {
      console.error('❌ Admin created but response failed:', error);
      return res.status(201).json({ 
        message: 'Admin created successfully despite error in email sending. Please inform them of temporary password.',
        tempPassword: newAdmin.tempPassword || 'Error: temp password not stored',
        admin: { 
          email: newAdmin.email, 
          name: newAdmin.name, 
          id: newAdmin._id,
          emailVerified: false,
          createdAt: newAdmin.createdAt
        },
        warning: error.message
      });
    }

    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({ error: 'Token expired' });
    }
    if (error.name === 'ValidationError') {
      return res.status(400).json({ error: error.message });
    }
    console.error('❌ Create admin error:', error);
    res.status(500).json({ error: 'Failed to create admin: ' + error.message });
  }
});

// Get all admins
router.get('/list-admins', async (req, res) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'No token provided' });
    }

    const token = authHeader.substring(7);
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Verify requester is admin
    const requester = await User.findById(decoded.id);
    if (!requester || requester.role !== 'admin') {
      return res.status(403).json({ error: 'Admin access required' });
    }

    // Get all admins
    const admins = await User.find({ role: 'admin' })
      .select('email name createdAt emailVerified')
      .sort({ createdAt: -1 });

    res.json({ admins });
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({ error: 'Token expired' });
    }
    console.error('Error fetching admins:', error);
    res.status(500).json({ error: 'Failed to fetch admins' });
  }
});

// Verify Email - Admin verifies their email address
router.post('/verify-email', async (req, res) => {
  try {
    const { token } = req.body;

    if (!token) {
      return res.status(400).json({ error: 'Verification token is required' });
    }

    // Verify token
    let decoded;
    try {
      decoded = jwt.verify(token, process.env.JWT_SECRET);
    } catch (error) {
      return res.status(400).json({ error: 'Invalid or expired verification token' });
    }

    if (decoded.type !== 'email_verification') {
      return res.status(400).json({ error: 'Invalid token type' });
    }

    // Find user by email
    const user = await User.findOne({ email: decoded.email, role: 'admin' });
    if (!user) {
      return res.status(404).json({ error: 'Admin not found' });
    }

    // Check if verification token matches
    if (user.emailVerificationToken !== token) {
      return res.status(400).json({ error: 'Invalid verification token' });
    }

    // Check if token has expired
    if (user.emailVerificationExpires < new Date()) {
      return res.status(400).json({ error: 'Verification token has expired' });
    }

    // Mark email as verified
    user.emailVerified = true;
    user.emailVerificationToken = null;
    user.emailVerificationExpires = null;
    await user.save();

    console.log(`✅ Email verified for admin: ${user.email}`);

    res.json({ 
      message: 'Email verified successfully',
      admin: { 
        email: user.email, 
        name: user.name,
        emailVerified: true
      }
    });
  } catch (error) {
    console.error('Email verification error:', error);
    res.status(500).json({ error: 'Failed to verify email' });
  }
});

module.exports = router;

// Development / operator-only: Force-issue password reset token and return URL
// Enabled when ALLOW_INSECURE_ADMIN_RESET=true OR NODE_ENV !== 'production'
router.post('/force-reset', async (req, res) => {
  try {
    const allow = (process.env.ALLOW_INSECURE_ADMIN_RESET === 'true') || (process.env.NODE_ENV !== 'production');
    if (!allow) {
      return res.status(403).json({ error: 'Force reset disabled in this environment' });
    }

    const { email } = req.body || {};
    if (!email) return res.status(400).json({ error: 'Email is required' });

    const user = await User.findOne({ email, role: 'admin' });
    if (!user) return res.status(404).json({ error: 'Admin user not found' });

    // Create reset token (JWT) - 1 hour expiry
    const resetToken = jwt.sign({ id: user._id, type: 'password_reset' }, process.env.JWT_SECRET, { expiresIn: '1h' });

    user.passwordResetToken = resetToken;
    user.passwordResetExpires = new Date(Date.now() + 3600000);
    await user.save();

    const resetUrl = `${process.env.FRONTEND_URL || 'http://localhost:3001'}/admin/reset-password?token=${resetToken}`;

    // Return the reset URL to the operator (do NOT enable in production)
    return res.json({ message: 'Force reset token issued', resetUrl });
  } catch (error) {
    console.error('Force reset error:', error);
    res.status(500).json({ error: 'Failed to issue force reset token' });
  }
});

// Development / operator-only: Create an admin account directly (no existing admin auth)
// Enabled when ALLOW_INSECURE_ADMIN_RESET=true OR NODE_ENV !== 'production'
router.post('/operator-create-admin', async (req, res) => {
  try {
    const allow = (process.env.ALLOW_INSECURE_ADMIN_RESET === 'true') || (process.env.NODE_ENV !== 'production');
    if (!allow) {
      return res.status(403).json({ error: 'Operator create-admin disabled in this environment' });
    }

    const { email, name, password } = req.body || {};
    if (!email || !name) return res.status(400).json({ error: 'Email and name are required' });

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) return res.status(400).json({ error: 'Invalid email' });

    // Check if admin already exists
    const existing = await User.findOne({ email });
    if (existing) return res.status(400).json({ error: 'User with this email already exists' });

    // Generate temporary password if none provided
    const tempPassword = password || (Math.random().toString(36).slice(-12) + 'A1!');
    const salt = await bcrypt.genSalt(10);
    const hashed = await bcrypt.hash(tempPassword, salt);

    const newAdmin = new User({
      email,
      name,
      password: hashed,
      role: 'admin',
      isAdmin: true,
      emailVerified: false
    });

    await newAdmin.save();

    // Try to send welcome email, but do not fail if email sending fails
    let emailSent = false;
    try {
      const { sendWelcomeEmail } = require('../utils/emailService');
      const verificationToken = jwt.sign({ email, type: 'email_verification' }, process.env.JWT_SECRET, { expiresIn: '24h' });
      newAdmin.emailVerificationToken = verificationToken;
      newAdmin.emailVerificationExpires = new Date(Date.now() + 24 * 60 * 60 * 1000);
      await newAdmin.save();
      await sendWelcomeEmail(email, tempPassword, verificationToken);
      emailSent = true;
    } catch (e) {
      console.error('Operator create-admin: welcome email failed', e.message);
    }

    return res.status(201).json({ message: 'Operator admin created', tempPassword, emailSent });
  } catch (error) {
    console.error('Operator create-admin error:', error);
    res.status(500).json({ error: 'Failed to create admin' });
  }
});
