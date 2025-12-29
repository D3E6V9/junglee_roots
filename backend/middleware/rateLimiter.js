/**
 * Rate Limiting Middleware for Chat Endpoint
 * 
 * Prevents API abuse by limiting requests per IP address.
 * Helps prevent unauthorized scraping and excessive API usage costs.
 * 
 * Installation:
 * npm install express-rate-limit
 */

try {
  const rateLimit = require('express-rate-limit');

  /**
   * Main chat endpoint limiter
   * 30 requests per 15 minutes per IP
   * Suitable for normal user interactions
   */
  const chatLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 30, // Limit each IP to 30 requests per windowMs
    message: 'Too many chat requests from this IP, please try again after 15 minutes.',
    standardHeaders: true, // Return rate limit info in RateLimit-* headers
    legacyHeaders: false, // Disable X-RateLimit-* headers
    skip: (req) => {
      // Skip rate limiting for admin users (optional)
      return req.user && req.user.isAdmin;
    },
    keyGenerator: (req) => {
      // Use X-Forwarded-For header if available (for load balancers)
      return req.get('X-Forwarded-For') || req.connection.remoteAddress;
    },
  });

  /**
   * Admin endpoint limiter (more generous)
   * 100 requests per 15 minutes
   * For admin configuration operations
   */
  const adminLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 100,
    message: 'Too many admin requests, please try again later.',
    standardHeaders: true,
    legacyHeaders: false,
  });

  /**
   * Strict limiter for authentication endpoints
   * 5 failed attempts per 15 minutes
   */
  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 5,
    message: 'Too many login attempts, please try again later.',
    standardHeaders: true,
    legacyHeaders: false,
    skipSuccessfulRequests: true, // Don't count successful requests
  });

  module.exports = {
    chatLimiter,
    adminLimiter,
    authLimiter,
  };
} catch (err) {
  console.warn('[RATE-LIMITER] express-rate-limit not installed. Install with: npm install express-rate-limit');
  console.warn('[RATE-LIMITER] Rate limiting will be disabled.');
  
  // Provide no-op middleware if package not installed
  const noOpMiddleware = (req, res, next) => next();
  
  module.exports = {
    chatLimiter: noOpMiddleware,
    adminLimiter: noOpMiddleware,
    authLimiter: noOpMiddleware,
  };
}
