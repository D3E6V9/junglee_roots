const Product = require('../models/mongodb/Product');

async function initializeDB(req, res, next) {
    try {
        // Check if products collection exists and has any documents
        const productCount = await Product.countDocuments();
        
        // If no products exist, create sample data
        if (productCount === 0 && req.method === 'POST' && req.path === '/api/admin/products') {
            console.log('First product being created, initializing sample data...');
            
            // After the first product is created successfully, we'll add sample products
            res.on('finish', async () => {
                if (res.statusCode === 201) {
                    try {
                        // Add sample products
                        await Product.insertMany([
                            {
                                name: 'Japanese Maple Bonsai',
                                description: 'Beautiful Japanese Maple bonsai tree, perfect for beginners',
                                price: 89.99,
                                originalPrice: 99.99,
                                stock: 10,
                                category: 'maple',
                                status: 'active',
                                sizeOptions: [
                                    { size: 'Small (8-10")', price: 89.99, onSale: false },
                                    { size: 'Medium (12-14")', price: 129.99, onSale: true },
                                    { size: 'Large (16-18")', price: 169.99, onSale: false }
                                ],
                                planterOptions: [
                                    { type: 'Ceramic Traditional', price: 0, isFree: true },
                                    { type: 'Glazed Modern', price: 45, isFree: false },
                                    { type: 'Natural Stone', price: 65, isFree: false }
                                ],
                                planterColors: ['Earth Brown', 'Stone Grey', 'Classic Black'],
                                image_url: 'https://example.com/japanese-maple.jpg'
                            },
                            {
                                name: 'Juniper Bonsai',
                                description: 'Classic Juniper bonsai, ideal for outdoor settings',
                                price: 49.99,
                                originalPrice: 69.99,
                                stock: 15,
                                category: 'juniper',
                                status: 'on-sale',
                                sizeOptions: [
                                    { size: 'Small (8-10")', price: 49.99, onSale: true },
                                    { size: 'Medium (12-14")', price: 79.99, onSale: false }
                                ],
                                planterOptions: [
                                    { type: 'Ceramic Traditional', price: 0, isFree: true },
                                    { type: 'Natural Stone', price: 55, isFree: false }
                                ],
                                planterColors: ['Earth Brown', 'Classic Black'],
                                image_url: 'https://example.com/juniper.jpg'
                            }
                        ]);
                        console.log('Sample products added successfully after first user product');
                        
                        // Notify connected clients about the new products
                        if (req.app.get('io')) {
                            req.app.get('io').emit('productsInitialized');
                        }
                    } catch (error) {
                        console.error('Error adding sample products:', error);
                    }
                }
            });
        }
        next();
    } catch (error) {
        console.error('Error in DB initializer:', error);
        next(error);
    }
}

module.exports = initializeDB;
