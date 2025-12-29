const { DataTypes, Model } = require('sequelize');
const sequelize = require('../db');
const Cart = require('./Cart');
const Product = require('./Product');

class CartItem extends Model {}

CartItem.init({
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  quantity: {
    type: DataTypes.INTEGER,
    allowNull: false
  }
  ,size: DataTypes.STRING
  ,planter_type: DataTypes.STRING
  ,color: DataTypes.STRING
}, {
  sequelize,
  modelName: 'CartItem',
  timestamps: false
});

CartItem.belongsTo(Cart, { foreignKey: 'cart_id' });
Cart.hasMany(CartItem, { foreignKey: 'cart_id' });
CartItem.belongsTo(Product, { foreignKey: 'product_id' });
Product.hasMany(CartItem, { foreignKey: 'product_id' });

module.exports = CartItem;
