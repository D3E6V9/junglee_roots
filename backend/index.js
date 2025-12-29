require('dotenv').config({ path: require('path').join(__dirname, '.env') });
const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const { createServer } = require('http');
const connectMongoDB = require('./config/mongodb');
const passport = require('passport');
const socketInit = require('./config/socket');
const session = require('express-session');
const User = require('./models/mongodb/User');
const { initializeContent } = require('./scripts/initialize-content');
const { initializeServices } = require('./scripts/initialize-services');

const app = express();
const PORT = process.env.PORT || 5000;

// Create HTTP server and initialize Socket.IO EARLY (before initialization)
const server = createServer(app);
let io = null;
// Avoid initializing socket.io during tests to prevent open handles in Jest runs
if (process.env.NODE_ENV !== 'test') {
  io = socketInit.init(server);
  app.set('io', io); // Store io instance on app object
} else {
  app.set('io', null);
}

// Connect to MongoDB and initialize the server
let isStarting = false;

const initializeServer = async () => {
  if (isStarting) {
    console.log('Server initialization already in progress...');
    return;
  }

  try {
    isStarting = true;
    console.log('Connecting to MongoDB...');
    await connectMongoDB();
    // Initialize default content after database connection
    await initializeContent();
    // Initialize default services
    await initializeServices();
    
    // Only start the server after initialization is complete
    if (require.main === module) {
      startServer();
    }
  } catch (error) {
    console.error('Failed to connect to MongoDB:', error);
    isStarting = false;
    process.exit(1);
  }
}

// Start the server function
function startServer() {
  server.listen(PORT, '0.0.0.0', () => {
    console.log('----------------------------------------');
    console.log(`🚀 Server running on port ${PORT}`);
    console.log(`📱 Frontend URL: ${process.env.FRONTEND_URL || 'http://localhost:3000'}`);
    console.log('🔒 CORS configured for: http://localhost:3000, http://localhost:3001, http://localhost:3002');
    console.log('🛡️ Admin routes protected with JWT authentication');
    console.log('----------------------------------------');
  });
}

// Only automatically initialize server when not running under test environment.
// Jest sets NODE_ENV=test which prevents running long-lived async initializers that
// may still log after test completion (causing "Cannot log after tests are done" warnings).
if (process.env.NODE_ENV !== 'test') {
  initializeServer();
} else {
  console.log('Running in test environment — server initialization deferred');
}

// Enhanced CORS configuration with specific origins
const corsOptions = {
  origin: [
    'http://localhost:3000',
    'http://localhost:3001',
    'http://localhost:3002',
    'http://localhost:5000',
    'http://localhost:5001'
  ],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS', 'PATCH'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'Accept'],
  exposedHeaders: ['Content-Range', 'X-Content-Range'],
};

app.use(cors(corsOptions));
// Removed duplicate and misplaced CORS options block

// Pre-flight requests
app.options('*', cors());

// Cookie parser middleware
app.use(cookieParser());

// Body parser middleware - increased limits for image uploads
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Logging middleware
app.use((req, res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
  console.log('Request Headers:', req.headers);
  if (req.body && Object.keys(req.body).length > 0) {
    console.log('Request Body:', req.body);
  }
  next();
});
app.use(session({ secret: 'bonsai_secret', resave: false, saveUninitialized: false }));
app.use(passport.initialize());
app.use(passport.session());

// Configure Passport strategies (must happen after initialize but before routes)
require('./config/passport-admin');

passport.serializeUser((user, done) => {
  done(null, user._id);
});
passport.deserializeUser(async (id, done) => {
  try {
    const user = await User.findById(id);
    done(null, user);
  } catch (err) {
    done(err);
  }
});

// Import routes (this also configures Passport strategies)
const authRoutes = require('./routes/auth');
const productsRoutes = require('./routes/products');
const adminProductRoutes = require('./routes/admin/products');
const cartRoutes = require('./routes/cart');
const orderRoutes = require('./routes/orders');
const analyticsRoutes = require('./routes/analytics');
const adminRoutes = require('./routes/admin');
const adminCustomersRoutes = require('./routes/admin/customers');
const promotionsRoutes = require('./routes/promotions');
const adminAuthRoutes = require('./routes/admin-auth');
const contentRoutes = require('./routes/content');
const servicesRoutes = require('./routes/services');
const aboutUsRoutes = require('./routes/admin/aboutus');
const socialLinksRoutes = require('./routes/social-links');
const chatRoutes = require('./routes/chat');
const adminChatbotInfoRoutes = require('./routes/admin/chatbotInfo');
const aiProductsRoutes = require('./routes/aiProducts');
const aiPromotionsRoutes = require('./routes/aiPromotions');
const aiSocialLinksRoutes = require('./routes/aiSocialLinks');

// API routes - IMPORTANT: Order matters! More specific paths must come after general paths
app.use('/api/auth', authRoutes);
app.use('/api/products', productsRoutes); // Add products routes
app.use('/api/admin/products', adminProductRoutes);
// Mount admin auth routes (login, OAuth, admin info) BEFORE general admin routes
app.use('/api/admin', adminAuthRoutes);
// Mount admin customers routes
app.use('/api/admin/customers', adminCustomersRoutes);
// Mount general admin routes (stats, orders, customers, activity)
app.use('/api/admin', adminRoutes);
app.use('/api/admin/content', contentRoutes);
app.use('/api/admin/aboutus', aboutUsRoutes); // Admin operations (POST, PUT, DELETE require auth)
app.use('/api/aboutus', aboutUsRoutes); // Public read-only access to AboutUs content
app.use('/api/content', contentRoutes);
// Admin management for Chatbot information (training prompts, behavior)
app.use('/api/admin/chatbot-info', adminChatbotInfoRoutes);
app.use('/api/services', servicesRoutes);
app.use('/api/cart', cartRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/analytics', analyticsRoutes);
// Wishlist feature disabled: routes removed from server mounting
app.use('/api/promotions', promotionsRoutes);
app.use('/api', socialLinksRoutes);
// Chat API (MVP) - minimal, non-invasive route for DB-based replies
app.use('/api/chat', chatRoutes);

// Public AI/product endpoints (safe: only whitelisted fields returned)
app.use('/api/ai', aiProductsRoutes);
// Public AI/promotions endpoints (safe read-only)
app.use('/api/ai', aiPromotionsRoutes);
// Public AI/social links endpoint (wrapper)
app.use('/api/ai', aiSocialLinksRoutes);

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Error:', err);
  res.status(500).json({ 
    message: err.message || 'Internal Server Error',
    stack: process.env.NODE_ENV === 'development' ? err.stack : undefined
  });
});

// Error handler (do not exit during tests)
server.on('error', (error) => {
  console.error('Server error:', error);
  // Do not call process.exit here so tests importing the app won't terminate the process
});

// Export app and server for tests and external tooling
module.exports = { app, server };
