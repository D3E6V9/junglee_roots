
const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  username: {
    type: String,
    required: true,
    unique: true
  },
  email: {
    type: String,
    required: true,
    unique: true
  },
  name: String,
  profilePhoto: String,
  passwordHash: {
    type: String,
    required: true
  },
  passwordResetToken: String,
  passwordResetExpires: Date,
    allowNull: true
  },
  role: {
    type: DataTypes.ENUM('user', 'admin'),
    defaultValue: 'user',
    allowNull: false
  }
}, {
  sequelize,
  modelName: 'User',
  timestamps: true
});


// Associations (if needed elsewhere)
// Add here if you want to set up more user associations

module.exports = User;
