const sequelize = require('../db');
const User = require('./User');
const Product = require('./Product');






const { DataTypes, Model } = require('sequelize');
// Removed duplicate imports

class Cart extends Model {}

Cart.init({
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  }
}, {
  sequelize,
  modelName: 'Cart',
  timestamps: true
});

Cart.belongsTo(User, { foreignKey: 'user_id', unique: true });
User.hasOne(Cart, { foreignKey: 'user_id' });

module.exports = Cart;
