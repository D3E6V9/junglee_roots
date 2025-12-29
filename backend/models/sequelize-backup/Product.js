
const { DataTypes, Model } = require('sequelize');
const sequelize = require('../db');

class Product extends Model {}

Product.init({
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  name: {
    type: DataTypes.STRING,
    allowNull: false
  },
  description: DataTypes.TEXT,
  price: {
    type: DataTypes.DECIMAL(10,2),
    allowNull: false
  },
  originalPrice: {
    type: DataTypes.DECIMAL(10,2),
    allowNull: true
  },
  image_url: DataTypes.STRING,
  stock: {
    type: DataTypes.INTEGER,
    defaultValue: 0
  },
  category: DataTypes.STRING,
  status: {
    type: DataTypes.STRING,
    defaultValue: 'active',
    validate: {
      isIn: [['active', 'inactive', 'draft']]
    }
  },
  sizeOptions: {
    type: DataTypes.TEXT,
    allowNull: false,
    defaultValue: JSON.stringify([
      { size: 'Small (8-10")', price: null, onSale: false },
      { size: 'Medium (12-14")', price: null, onSale: false },
      { size: 'Large (16-18")', price: null, onSale: false }
    ]),
    get() {
      const raw = this.getDataValue('sizeOptions');
      return raw ? JSON.parse(raw) : [];
    },
    set(val) {
      this.setDataValue('sizeOptions', JSON.stringify(val));
    }
  },
  planterOptions: {
    type: DataTypes.TEXT,
    allowNull: false,
    defaultValue: JSON.stringify([
      { type: 'Ceramic Traditional', price: 0, isFree: true },
      { type: 'Glazed Modern', price: 45, isFree: false },
      { type: 'Natural Stone', price: 65, isFree: false }
    ]),
    get() {
      const raw = this.getDataValue('planterOptions');
      return raw ? JSON.parse(raw) : [];
    },
    set(val) {
      this.setDataValue('planterOptions', JSON.stringify(val));
    }
  },
  planterColors: {
    type: DataTypes.TEXT,
    allowNull: false,
    defaultValue: JSON.stringify(['Earth Brown', 'Stone Grey', 'Classic Black']),
    get() {
      const raw = this.getDataValue('planterColors');
      return raw ? JSON.parse(raw) : [];
    },
    set(val) {
      this.setDataValue('planterColors', JSON.stringify(val));
    }
  }
}, {
  sequelize,
  modelName: 'Product',
  timestamps: true
});

module.exports = Product;
