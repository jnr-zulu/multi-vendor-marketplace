const { sequelize } = require('../config/database');
const User = require('./User');
const Vendor = require('./Vendor');
const Category = require('./Category');
const Product = require('./Product');
const Order = require('./Order');
const OrderItem = require('./OrderItem');

// Define associations here
User.hasOne(Vendor, { foreignKey: 'userId', onDelete: 'CASCADE' });
Vendor.belongsTo(User, { foreignKey: 'userId' });

Vendor.hasMany(Product, { foreignKey: 'vendorId', onDelete: 'CASCADE' });
Product.belongsTo(Vendor, { foreignKey: 'vendorId' });

Category.hasMany(Product, { foreignKey: 'categoryId' });
Product.belongsTo(Category, { foreignKey: 'categoryId' });

Order.belongsTo(User, { as: 'customer', foreignKey: 'customerId' });
User.hasMany(Order, { foreignKey: 'customerId' });

Order.hasMany(OrderItem, { foreignKey: 'orderId', onDelete: 'CASCADE' });
OrderItem.belongsTo(Order, { foreignKey: 'orderId' });

OrderItem.belongsTo(Product, { foreignKey: 'productId' });
Product.hasMany(OrderItem, { foreignKey: 'productId' });

OrderItem.belongsTo(Vendor, { foreignKey: 'vendorId' });
Vendor.hasMany(OrderItem, { foreignKey: 'vendorId' });

module.exports = {
  sequelize,
  User,
  Vendor,
  Category,
  Product,
  Order,
  OrderItem
};