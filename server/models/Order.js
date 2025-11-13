const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Order = sequelize.define('Order', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  customerId: {
    type: DataTypes.INTEGER,
    allowNull: false
  },
  orderNumber: {
    type: DataTypes.STRING(50),
    unique: true,
    allowNull: false
  },
  status: {
    type: DataTypes.STRING(20),
    defaultValue: 'pending',
    validate: {
      isIn: [['pending', 'processing', 'shipped', 'delivered', 'cancelled']]
    }
  },
  subtotal: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false
  },
  tax: {
    type: DataTypes.DECIMAL(10, 2),
    defaultValue: 0.00
  },
  shipping: {
    type: DataTypes.DECIMAL(10, 2),
    defaultValue: 0.00
  },
  total: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false
  },
  shippingAddress: {
    type: DataTypes.TEXT,
    get() {
      const raw = this.getDataValue('shippingAddress');
      return raw ? JSON.parse(raw) : null;
    },
    set(val) {
      this.setDataValue('shippingAddress', JSON.stringify(val));
    }
  },
  billingAddress: {
    type: DataTypes.TEXT,
    get() {
      const raw = this.getDataValue('billingAddress');
      return raw ? JSON.parse(raw) : null;
    },
    set(val) {
      this.setDataValue('billingAddress', JSON.stringify(val));
    }
  },
  paymentMethod: {
    type: DataTypes.STRING(50)
  },
  paymentStatus: {
    type: DataTypes.STRING(20),
    defaultValue: 'pending',
    validate: {
      isIn: [['pending', 'paid', 'failed', 'refunded']]
    }
  },
  notes: {
    type: DataTypes.TEXT
  }
}, {
  timestamps: true
});

module.exports = Order;