const { Sequelize } = require('sequelize');
require('dotenv').config();

const sequelize = new Sequelize(
  process.env.DB_NAME || 'MultiVendorMarketplace',
  process.env.DB_USER || 'root',
  process.env.DB_PASSWORD || 'your_password',
  {
    host: process.env.DB_HOST || 'localhost',
    dialect: 'mysql',
    port: process.env.DB_PORT || 3306,
    logging: console.log
  }
);

const testConnection = async () => {
  try {
    await sequelize.authenticate();
    console.log('✓ Database connection established successfully.');
    return true;
  } catch (error) {
    console.error('✗ Unable to connect to database:', error.message);
    return false;
  }
};

const syncDatabase = async () => {
  try {
    await sequelize.sync({ alter: false });
    console.log('✓ Database models synchronized.');
  } catch (error) {
    console.error('✗ Error synchronizing database:', error);
  }
};

module.exports = {
  sequelize,
  testConnection,
  syncDatabase
};