const express = require('express');
const Product = require('../../models/mongodb/Product');
const adminAuth = require('../../middleware/adminAuth');
const dbInitializer = require('../../middleware/dbInitializer');
const { logActivity } = require('../../services/activityLogger');
const imageService = require('../../services/imageService');
const { upload, validateImageFile, validateImageURL } = require('../../middleware/imageUpload');
const router = express.Router();

// Validate product data
const validateProduct = (data) => {
  const errors = [];
  if (!data.name) errors.push('Product name is required');
  if (!data.price) errors.push('Price is required');
  if (data.status === 'on-sale' && !data.originalPrice) errors.push('Original price is required when product status is On Sale');
  return errors;
};

// Admin routes
router.post('/', adminAuth, dbInitializer, async (req, res) => {
  try {
    console.log('Creating new product:', req.body);
    
    // Validate product data
    const validationErrors = validateProduct(req.body);
    if (validationErrors.length > 0) {
      return res.status(400).json({ 
        message: 'Validation failed',
        errors: validationErrors 
      });
    }

    // Create product with all fields
    const productData = {
      name: req.body.name,
      description: req.body.description,
      price: parseFloat(req.body.price),
      originalPrice: req.body.originalPrice ? parseFloat(req.body.originalPrice) : undefined,
      stock: parseInt(req.body.stock) || 0,
      status: req.body.status,
      featured: req.body.featured || false,
      isNew: req.body.isNew || false,
      age: req.body.age ? parseInt(req.body.age) : undefined,
      dimensions: req.body.dimensions,
      careInstructions: req.body.careInstructions,
      image_url: req.body.image_url,
      badges: req.body.badges || [],
      notification: req.body.notification || {
        message: '',
        type: 'info',
        active: false
      }
    };

    const product = new Product(productData);
    await product.save();
    
    // Emit socket event for real-time updates
    req.app.get('io').emit('productCreated', product);
  // Log admin activity
  try { await logActivity('admin', req.user?._id || null, 'created_product', { productId: product._id.toString(), name: product.name }); } catch (e) { console.error('Activity log failed', e); }
    
    res.status(201).json(product);
  } catch (error) {
    console.error('Error creating product:', error);
    res.status(500).json({ 
      message: error.message || 'Failed to create product',
      error: error 
    });
  }
});

// Get all products (admin)
router.get('/', adminAuth, async (req, res) => {
  try {
    const { search, status } = req.query;
    
    const query = {};
    if (status && status !== 'All Status') query.status = status;
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } }
      ];
    }
    
    const products = await Product.find(query).sort({ createdAt: -1 });
    res.json(products);
  } catch (error) {
    console.error('Error fetching products:', error);
    res.status(500).json({ message: 'Failed to fetch products' });
  }
});

// Update product
router.put('/:id', adminAuth, async (req, res) => {
  try {
    const product = await Product.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );
    
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }
    
    // Emit socket event for real-time updates
    req.app.get('io').emit('productUpdated', product);
  // Log admin activity
  try { await logActivity('admin', req.user?._id || null, 'updated_product', { productId: product._id.toString(), changes: req.body }); } catch (e) { console.error('Activity log failed', e); }
    
    res.json(product);
  } catch (error) {
    console.error('Error updating product:', error);
    res.status(500).json({ message: 'Failed to update product' });
  }
});

// Delete product
router.delete('/:id', adminAuth, async (req, res) => {
  try {
    const product = await Product.findByIdAndDelete(req.params.id);
    
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }
    
    // Emit socket event for real-time updates
    req.app.get('io').emit('productDeleted', req.params.id);
  try { await logActivity('admin', req.user?._id || null, 'deleted_product', { productId: req.params.id }); } catch (e) { console.error('Activity log failed', e); }
    
    res.json({ message: 'Product deleted successfully' });
  } catch (error) {
    console.error('Error deleting product:', error);
    res.status(500).json({ message: 'Failed to delete product' });
  }
});

// IMAGE ENDPOINTS

// POST - Upload image file
router.post('/:id/images', adminAuth, upload.single('image'), validateImageFile, async (req, res) => {
  try {
    console.log('🖼️  IMAGE UPLOAD START');
    console.log('Product ID:', req.params.id);
    console.log('File:', req.file ? 'YES' : 'NO');
    
    const product = await Product.findById(req.params.id);
    console.log('Product found:', product ? 'YES' : 'NO');
    
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    if (product.images.length >= 8) {
      return res.status(400).json({ message: 'Maximum 8 images allowed per product' });
    }

    // Upload to Cloudinary
    const imageData = await imageService.uploadImageToCloudinary(
      req.file.buffer,
      req.params.id
    );
    
    console.log('Cloudinary upload:', imageData ? 'SUCCESS' : 'FAILED');

    // Add to product
    const newImage = {
      url: imageData.url,
      thumbnail: imageData.thumbnail,
      sourceType: 'upload',
      cloudinaryPublicId: imageData.publicId,
      title: req.body.title || `Image ${product.images.length + 1}`,
      alt: req.body.alt || '',
      order: product.images.length,
      uploadedAt: new Date()
    };

    product.images.push(newImage);
    console.log('Images after push:', product.images.length);
    
    if (product.images.length === 1) {
      product.primaryImageIndex = 0;
    }

    await product.save();
    
    console.log('Product saved. Images in DB:', product.images.length);
    console.log('🖼️  IMAGE UPLOAD COMPLETE');

    // Emit real-time update
    req.app.get('io').emit('productImagesUpdated', {
      productId: product._id,
      images: product.images,
      action: 'added'
    });

    await logActivity('admin', req.user?._id || null, 'uploaded_image', { 
      productId: req.params.id,
      imageUrl: imageData.url 
    });

    res.json({
      message: 'Image uploaded successfully',
      image: newImage,
      totalImages: product.images.length
    });
  } catch (error) {
    console.error('❌ Error uploading image:', error);
    const errorMessage = error.message || 'Failed to upload image';
    const statusCode = error.http_code || 500;
    
    // Provide detailed error information for debugging
    res.status(statusCode).json({ 
      message: errorMessage,
      error: process.env.NODE_ENV === 'development' ? error : undefined
    });
  }
});

// POST - Add image from URL
router.post('/:id/images/url', adminAuth, validateImageURL, async (req, res) => {
  try {
    const { url, title, alt } = req.body;
    
    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    if (product.images.length >= 8) {
      return res.status(400).json({ message: 'Maximum 8 images allowed per product' });
    }

    // Validate URL
    await imageService.validateImageURL(url);

    // Add to product
    const newImage = {
      url: url,
      thumbnail: url,
      sourceType: 'url',
      cloudinaryPublicId: null,
      title: title || `Image ${product.images.length + 1}`,
      alt: alt || '',
      order: product.images.length,
      uploadedAt: new Date()
    };

    product.images.push(newImage);
    if (product.images.length === 1) {
      product.primaryImageIndex = 0;
    }

    await product.save();

    // Emit real-time update
    req.app.get('io').emit('productImagesUpdated', {
      productId: product._id,
      images: product.images,
      action: 'added'
    });

    await logActivity('admin', req.user?._id || null, 'added_image_url', { 
      productId: req.params.id,
      imageUrl: url 
    });

    res.json({
      message: 'Image URL added successfully',
      image: newImage,
      totalImages: product.images.length
    });
  } catch (error) {
    console.error('Error adding image URL:', error);
    res.status(400).json({ message: error.message || 'Failed to add image URL' });
  }
});

// PUT - Update image metadata (alt, title, order, primary)
router.put('/:id/images/:index', adminAuth, async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    const index = parseInt(req.params.index);
    if (index < 0 || index >= product.images.length) {
      return res.status(400).json({ message: 'Invalid image index' });
    }

    const { title, alt, order, isPrimary } = req.body;

    if (title !== undefined) product.images[index].title = title;
    if (alt !== undefined) product.images[index].alt = alt;
    
    if (order !== undefined) {
      const newOrder = parseInt(order);
      if (newOrder >= 0 && newOrder < product.images.length) {
        const [moved] = product.images.splice(index, 1);
        product.images.splice(newOrder, 0, moved);
        product.images.forEach((img, i) => img.order = i);
      }
    }

    if (isPrimary) {
      product.primaryImageIndex = index;
    }

    await product.save();

    // Emit real-time update
    req.app.get('io').emit('productImagesUpdated', {
      productId: product._id,
      images: product.images,
      action: 'updated'
    });

    await logActivity('admin', req.user?._id || null, 'updated_image_metadata', { 
      productId: req.params.id,
      imageIndex: index,
      changes: { title, alt, order, isPrimary }
    });

    res.json({
      message: 'Image updated successfully',
      image: product.images[index],
      images: product.images
    });
  } catch (error) {
    console.error('Error updating image:', error);
    res.status(500).json({ message: 'Failed to update image' });
  }
});

// DELETE - Remove image
router.delete('/:id/images/:index', adminAuth, async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    const index = parseInt(req.params.index);
    if (index < 0 || index >= product.images.length) {
      return res.status(400).json({ message: 'Invalid image index' });
    }

    const removedImage = product.images[index];

    // Delete from Cloudinary if it's an uploaded image
    if (removedImage.sourceType === 'upload' && removedImage.cloudinaryPublicId) {
      try {
        await imageService.deleteImageFromCloudinary(removedImage.cloudinaryPublicId);
      } catch (e) {
        console.error('Cloudinary deletion failed:', e);
      }
    }

    // Remove from array
    product.images.splice(index, 1);
    
    // Reorder remaining images
    product.images.forEach((img, i) => img.order = i);

    // Adjust primary image index if needed
    if (product.primaryImageIndex >= product.images.length) {
      product.primaryImageIndex = Math.max(0, product.images.length - 1);
    }

    await product.save();

    // Emit real-time update
    req.app.get('io').emit('productImagesUpdated', {
      productId: product._id,
      images: product.images,
      action: 'deleted'
    });

    await logActivity('admin', req.user?._id || null, 'deleted_image', { 
      productId: req.params.id,
      imageIndex: index,
      imageUrl: removedImage.url
    });

    res.json({
      message: 'Image deleted successfully',
      totalImages: product.images.length,
      images: product.images
    });
  } catch (error) {
    console.error('Error deleting image:', error);
    res.status(500).json({ message: 'Failed to delete image' });
  }
});

// GET - Get product with images (public endpoint - update if exists)
router.get('/:id', async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }
    res.json(product);
  } catch (error) {
    console.error('Error fetching product:', error);
    res.status(500).json({ message: 'Failed to fetch product' });
  }
});

module.exports = router;
