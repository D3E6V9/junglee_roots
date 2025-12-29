const sequelize = require('../db');
const User = require('./User');




const { DataTypes, Model } = require('sequelize');
// Removed duplicate import of sequelize

class Promotion extends Model {}

Promotion.init({
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  code: {
    type: DataTypes.STRING,
    unique: true,
    allowNull: false
  },
  description: DataTypes.STRING,
  discount_percent: {
    type: DataTypes.DECIMAL(5,2),
    allowNull: false
  },
  active: {
    type: DataTypes.BOOLEAN,
    defaultValue: true
  },
  start_date: DataTypes.DATE,
  end_date: DataTypes.DATE
}, {
  sequelize,
  modelName: 'Promotion',
  timestamps: false
});

module.exports = Promotion;
