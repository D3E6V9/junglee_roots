const passport = require('passport');
const GoogleStrategy = require('passport-google-oauth20').Strategy;
const User = require('../models/mongodb/User');
const bcrypt = require('bcryptjs');
const fs = require('fs');

// Configure Admin Google Strategy
const callbackURL = process.env.GOOGLE_ADMIN_CALLBACK_URL || "http://localhost:5000/api/admin/google/callback";
console.log('[PASSPORT ADMIN] Initializing Google Admin Strategy');
console.log('[PASSPORT ADMIN] GOOGLE_CLIENT_ID env var exists:', !!process.env.GOOGLE_CLIENT_ID);
console.log('[PASSPORT ADMIN] GOOGLE_CLIENT_SECRET env var exists:', !!process.env.GOOGLE_CLIENT_SECRET);
console.log('[PASSPORT ADMIN] GOOGLE_ADMIN_CALLBACK_URL env var:', process.env.GOOGLE_ADMIN_CALLBACK_URL);
console.log('[PASSPORT ADMIN] Using Callback URL:', callbackURL);
console.log('[PASSPORT ADMIN] Using Client ID:', process.env.GOOGLE_CLIENT_ID?.substring(0, 20) + '...');

// Log to file as well
try { 
  fs.appendFileSync('logs/oauth-debug.log', `[PASSPORT ADMIN] Using Callback URL: ${callbackURL}\n`); 
  fs.appendFileSync('logs/oauth-debug.log', `[PASSPORT ADMIN] Using Client ID: ${process.env.GOOGLE_CLIENT_ID?.substring(0, 20)}...\n`); 
} catch(e){/* ignore */}

passport.use('google-admin', new GoogleStrategy({
    clientID: process.env.GOOGLE_CLIENT_ID,
    clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    callbackURL: callbackURL,
    proxy: true
}, async (accessToken, refreshToken, profile, done) => {
    try {
        // Log verification step (masking sensitive bits)
        const maskedEmail = (profile.emails?.[0]?.value || '').replace(/(.{2})(.*)(@.*)/, '$1***$3');
        console.log(`[ADMIN AUTH] Google strategy verify - ${new Date().toISOString()} - profile.id=${profile.id} - email=${maskedEmail}`);
        try { fs.appendFileSync('logs/oauth-debug.log', `[ADMIN AUTH] Google strategy verify - ${new Date().toISOString()} - profile.id=${profile.id} - email=${maskedEmail}\n`); } catch(e){/* ignore */}

        let user = await User.findOne({ email: profile.emails[0].value });
        
        if (!user) {
            console.log(`[ADMIN AUTH] Creating user for ${maskedEmail}`);
            try { fs.appendFileSync('logs/oauth-debug.log', `[ADMIN AUTH] Creating user for ${maskedEmail}\n`); } catch(e){/* ignore */}
            // Create new user if doesn't exist
            user = await User.create({
                email: profile.emails[0].value,
                name: profile.displayName,
                profilePhoto: profile.photos[0]?.value,
                googleId: profile.id,
                username: null,
                // Generate a random password for OAuth users (they won't use it for admin login)
                password: await bcrypt.hash(require('crypto').randomBytes(16).toString('hex'), 8)
            });
        } else if (!user.googleId) {
            console.log(`[ADMIN AUTH] Linking googleId for ${maskedEmail}`);
            try { fs.appendFileSync('logs/oauth-debug.log', `[ADMIN AUTH] Linking googleId for ${maskedEmail}\n`); } catch(e){/* ignore */}
            // Link Google account to existing user
            user.googleId = profile.id;
            user.profilePhoto = profile.photos[0]?.value;
            await user.save();
        }
        
        console.log(`[ADMIN AUTH] Strategy verify - done - user.id=${user._id}`);
        try { fs.appendFileSync('logs/oauth-debug.log', `[ADMIN AUTH] Strategy verify - done - user.id=${user._id}\n`); } catch(e){/* ignore */}
        done(null, user);
    } catch (error) {
        console.error('[ADMIN AUTH] Google strategy error:', error);
        done(error);
    }
}));

module.exports = passport;
