/* global use, db */
// MongoDB Playground for Bonsai E-commerce

// Select the database to use.
use('bonsai_db');

// Insert sample products
db.getCollection('products').insertMany([
  {
    'name': 'Japanese Maple Bonsai',
    'description': 'Beautiful Japanese Maple bonsai tree, perfect for beginners',
    'price': 89.99,
    'originalPrice': 99.99,
    'stock': 10,
    'category': 'maple',
    'status': 'active',
    'sizeOptions': [
      { 'size': 'Small (8-10")', 'price': 89.99, 'onSale': false },
      { 'size': 'Medium (12-14")', 'price': 129.99, 'onSale': true },
      { 'size': 'Large (16-18")', 'price': 169.99, 'onSale': false }
    ],
    'planterOptions': [
      { 'type': 'Ceramic Traditional', 'price': 0, 'isFree': true },
      { 'type': 'Glazed Modern', 'price': 45, 'isFree': false },
      { 'type': 'Natural Stone', 'price': 65, 'isFree': false }
    ],
    'planterColors': ['Earth Brown', 'Stone Grey', 'Classic Black'],
    'image_url': 'https://example.com/japanese-maple.jpg'
  },
  {
    'name': 'Juniper Bonsai',
    'description': 'Classic Juniper bonsai, ideal for outdoor settings',
    'price': 49.99,
    'originalPrice': 59.99,
    'stock': 15,
    'category': 'juniper',
    'status': 'active',
    'sizeOptions': [
      { 'size': 'Small (8-10")', 'price': 49.99, 'onSale': true },
      { 'size': 'Medium (12-14")', 'price': 79.99, 'onSale': false }
    ],
    'planterOptions': [
      { 'type': 'Ceramic Traditional', 'price': 0, 'isFree': true },
      { 'type': 'Natural Stone', 'price': 55, 'isFree': false }
    ],
    'planterColors': ['Earth Brown', 'Classic Black'],
    'image_url': 'https://example.com/juniper.jpg'
  }
]);

// Query 1: Find all active products
const activeProducts = db.getCollection('products').find({
  status: 'active'
}).toArray();

// Query 2: Find products with price less than 100
const affordableProducts = db.getCollection('products').find({
  price: { $lt: 100 }
}).toArray();

// Query 3: Complex aggregation to get product statistics
db.getCollection('products').aggregate([
  { $match: { status: 'active' } },
  { $group: {
    _id: '$category',
    averagePrice: { $avg: '$price' },
    totalProducts: { $sum: 1 },
    totalStock: { $sum: '$stock' }
  }},
  { $sort: { averagePrice: -1 }}
]);

// Query 4: Find products with specific planter options
db.getCollection('products').find({
  'planterOptions.type': 'Natural Stone'
}).toArray();

// Query 5: Search products by name (case-insensitive)
db.getCollection('products').find({
  name: { $regex: 'japanese', $options: 'i' }
}).toArray();
