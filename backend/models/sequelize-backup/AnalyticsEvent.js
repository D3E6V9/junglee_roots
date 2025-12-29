const { DataTypes, Model } = require('sequelize');
const sequelize = require('../db');
const User = require('./User');

class AnalyticsEvent extends Model {}

AnalyticsEvent.init({
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  event: {
    type: DataTypes.STRING,
    allowNull: false
  },
  user_id: {
    type: DataTypes.UUID,
    allowNull: true
  },
  session_id: {
    type: DataTypes.STRING,
    allowNull: false
  },
  data: {
    type: DataTypes.JSON,
    allowNull: true
  },
  timestamp: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW
  }
}, {
  sequelize,
  modelName: 'AnalyticsEvent',
  timestamps: false
});

AnalyticsEvent.belongsTo(User, { foreignKey: 'user_id' });
User.hasMany(AnalyticsEvent, { foreignKey: 'user_id' });

module.exports = AnalyticsEvent;
