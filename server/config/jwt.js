// server/config/jwt.js
const dotenv = require('dotenv');

dotenv.config();

const jwtConfig = {
  // JWT secret keys
  accessTokenSecret: process.env.JWT_ACCESS_SECRET || 'your-super-secret-access-key-change-in-production',
  refreshTokenSecret: process.env.JWT_REFRESH_SECRET || 'your-super-secret-refresh-key-change-in-production',
  
  // Token expiration times
  accessTokenExpiry: process.env.JWT_ACCESS_EXPIRY || '15m', // 15 minutes
  refreshTokenExpiry: process.env.JWT_REFRESH_EXPIRY || '7d', // 7 days
  
  // Token options
  accessTokenOptions: {
    expiresIn: process.env.JWT_ACCESS_EXPIRY || '15m',
    issuer: 'multi-vendor-marketplace',
    audience: 'marketplace-users'
  },
  
  refreshTokenOptions: {
    expiresIn: process.env.JWT_REFRESH_EXPIRY || '7d',
    issuer: 'multi-vendor-marketplace',
    audience: 'marketplace-users'
  },
  
  // Cookie options for tokens
  cookieOptions: {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production', // Only HTTPS in production
    sameSite: process.env.NODE_ENV === 'production' ? 'strict' : 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days in milliseconds
  },
  
  // Password reset token expiry
  resetTokenExpiry: '1h', // 1 hour
  
  // Email verification token expiry
  verificationTokenExpiry: '24h', // 24 hours
  
  // JWT algorithm
  algorithm: 'HS256'
};

// Validate required secrets in production
if (process.env.NODE_ENV === 'production') {
  if (
    jwtConfig.accessTokenSecret === 'your-super-secret-access-key-change-in-production' ||
    jwtConfig.refreshTokenSecret === 'your-super-secret-refresh-key-change-in-production'
  ) {
    console.error('⚠️  WARNING: Using default JWT secrets in production is not secure!');
    console.error('Please set JWT_ACCESS_SECRET and JWT_REFRESH_SECRET environment variables.');
  }
}

module.exports = jwtConfig;