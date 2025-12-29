
// Import MongoDB models
const User = require('./mongodb/User');
const Product = require('./mongodb/Product');
const Order = require('./mongodb/Order');
const Cart = require('./mongodb/Cart');
const Content = require('./mongodb/Content');
const AboutUs = require('./mongodb/AboutUs');

// Ensure all models are initialized before associations
// Associations
setImmediate(() => {
});

module.exports = {
  User,
  Product,
  Order,
  Cart,
  Content,
  AboutUs
};
