const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Vendor = sequelize.define('Vendor', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  userId: {
    type: DataTypes.INTEGER,
    allowNull: false
  },
  storeName: {
    type: DataTypes.STRING(100),
    unique: true,
    allowNull: false
  },
  storeDescription: {
    type: DataTypes.TEXT
  },
  logo: {
    type: DataTypes.STRING(255)
  },
  banner: {
    type: DataTypes.STRING(255)
  },
  status: {
    type: DataTypes.STRING(20),
    defaultValue: 'pending',
    validate: {
      isIn: [['pending', 'approved', 'rejected', 'suspended']]
    }
  },
  rating: {
    type: DataTypes.DECIMAL(3, 2),
    defaultValue: 0.00
  },
  totalSales: {
    type: DataTypes.DECIMAL(12, 2),
    defaultValue: 0.00
  }
}, {
  timestamps: true
});

module.exports = Vendor;