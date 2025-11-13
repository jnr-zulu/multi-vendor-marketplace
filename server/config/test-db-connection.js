// test-db-connection.js
require('dotenv').config();
const { Sequelize } = require('sequelize');

const sequelize = new Sequelize(
  process.env.DB_NAME,
  process.env.DB_USER,
  process.env.DB_PASSWORD,
  {
    host: process.env.DB_HOST,
    port: 1433,
    dialect: 'mssql',
        dialectOptions: {
    options: {
        trustedConnection: true,
        trustServerCertificate: true,
        encrypt: true,
     },
    }
  }
);

async function testConnection() {
  try {
    await sequelize.authenticate();
    console.log('✅ Connection successful!');
    await sequelize.close();
    process.exit(0);
  } catch (error) {
    console.error('❌ Connection failed:', error.message);
    console.error('Full error:', error);
    process.exit(1);
  }
}

testConnection();