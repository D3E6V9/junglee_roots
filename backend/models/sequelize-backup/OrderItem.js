const { DataTypes, Model } = require('sequelize');
const sequelize = require('../db');
const Order = require('./Order');
const Product = require('./Product');


class OrderItem extends Model {}

OrderItem.init({
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  quantity: {
    type: DataTypes.INTEGER,
    allowNull: false
  },
  price: {
    type: DataTypes.DECIMAL(10,2),
    allowNull: false
  },
  size: DataTypes.STRING,
  planter_type: DataTypes.STRING,
  color: DataTypes.STRING
}, {
  sequelize,
  modelName: 'OrderItem',
  timestamps: false
});


// Associations
OrderItem.belongsTo(Order, { foreignKey: 'order_id' });
Order.hasMany(OrderItem, { foreignKey: 'order_id' });
OrderItem.belongsTo(Product, { foreignKey: 'product_id' });
Product.hasMany(OrderItem, { foreignKey: 'product_id' });


