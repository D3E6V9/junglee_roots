const sequelize = require('../db');
const User = require('./User');
const Product = require('./Product');






const { DataTypes, Model } = require('sequelize');
// Removed duplicate imports

class Wishlist extends Model {}

Wishlist.init({
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  }
  ,size: DataTypes.STRING
  ,planter_type: DataTypes.STRING
  ,color: DataTypes.STRING
}, {
  sequelize,
  modelName: 'Wishlist',
  timestamps: true
});

Wishlist.belongsTo(User, { foreignKey: 'user_id' });
Wishlist.belongsTo(Product, { foreignKey: 'product_id' });
User.hasMany(Wishlist, { foreignKey: 'user_id' });
Product.hasMany(Wishlist, { foreignKey: 'product_id' });

module.exports = Wishlist;
