const multer = require('multer');

const storage = multer.memoryStorage();

const fileFilter = (req, file, cb) => {
  const validMimes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
  
  if (validMimes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Only JPG, PNG, WebP, and GIF images allowed'), false);
  }
};

const upload = multer({
  storage: storage,
  limits: {
    fileSize: 5 * 1024 * 1024 // 5MB
  },
  fileFilter: fileFilter
});

// Validation middleware
const validateImageFile = (req, res, next) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No file provided' });
  }

  const file = req.file;
  
  if (file.size < 1024) {
    return res.status(400).json({ error: 'File too small (minimum 1KB)' });
  }

  if (file.size > 5242880) {
    return res.status(400).json({ error: 'File too large (maximum 5MB)' });
  }

  // Additional validation: Check file mimetype
  const validMimes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
  if (!validMimes.includes(file.mimetype)) {
    return res.status(400).json({ 
      error: `Invalid image format: ${file.mimetype}. Allowed formats: JPEG, PNG, WebP, GIF` 
    });
  }

  next();
};

const validateImageURL = (req, res, next) => {
  const { url } = req.body;

  if (!url) {
    return res.status(400).json({ error: 'URL is required' });
  }

  if (!url.match(/^https?:\/\/.+\.(jpg|jpeg|png|webp|gif)$/i)) {
    return res.status(400).json({ error: 'Invalid image URL format' });
  }

  next();
};

module.exports = {
  upload,
  validateImageFile,
  validateImageURL
};
