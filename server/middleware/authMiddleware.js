const jwt = require('jsonwebtoken');
const sql = require('mssql');

/**
 * Authentication Middleware for Microsoft SQL Server
 * Verifies JWT tokens and attaches user information to the request
 */

// Database configuration (make sure to set these in your .env file)
const config = {
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  server: process.env.DB_SERVER || 'localhost',
  database: process.env.DB_NAME,
  options: {
    encrypt: true, // Use encryption
    trustServerCertificate: true // For local development
  }
};

// Verify JWT token and attach user to request
const authenticate = async (req, res, next) => {
  try {
    // Get token from header
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        message: 'No token provided. Authentication required.'
      });
    }

    const token = authHeader.substring(7); // Remove 'Bearer ' prefix

    // Verify token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Connect to SQL Server
    const pool = await sql.connect(config);

    // Get user from database
    const result = await pool.request()
      .input('userId', sql.Int, decoded.userId)
      .query(`
        SELECT userId, email, firstName, lastName, role, accountStatus
        FROM Users
        WHERE userId = @userId
      `);

    if (result.recordset.length === 0) {
      await pool.close();
      return res.status(401).json({
        success: false,
        message: 'User not found. Invalid token.'
      });
    }

    const user = result.recordset[0];

    // Check if account is active
    if (user.accountStatus !== 'active') {
      await pool.close();
      return res.status(403).json({
        success: false,
        message: `Account is ${user.accountStatus}. Please contact support.`
      });
    }

    // Close connection
    await pool.close();

    // Attach user to request
    req.user = user;
    next();

  } catch (error) {
    if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({
        success: false,
        message: 'Invalid token. Authentication failed.'
      });
    }
    
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({
        success: false,
        message: 'Token expired. Please login again.'
      });
    }

    console.error('Authentication error:', error);
    return res.status(500).json({
      success: false,
      message: 'Authentication error occurred.'
    });
  }
};

// Optional authentication - doesn't fail if no token provided
const optionalAuth = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      req.user = null;
      return next();
    }

    const token = authHeader.substring(7);
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const pool = await sql.connect(config);
    const result = await pool.request()
      .input('userId', sql.Int, decoded.userId)
      .query(`
        SELECT userId, email, firstName, lastName, role, accountStatus
        FROM Users
        WHERE userId = @userId
      `);

    await pool.close();

    req.user = (result.recordset.length > 0 && result.recordset[0].accountStatus === 'active') 
      ? result.recordset[0] 
      : null;
    next();

  } catch (error) {
    req.user = null;
    next();
  }
};

// Role-based authorization middleware
const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required.'
      });
    }

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. Insufficient permissions.'
      });
    }

    next();
  };
};

// Vendor authorization - checks if user is a vendor and owns the resource
const authorizeVendor = async (req, res, next) => {
  try {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required.'
      });
    }

    if (req.user.role !== 'vendor' && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Access denied. Vendor account required.'
      });
    }

    // Get vendor profile
    const pool = await sql.connect(config);
    const result = await pool.request()
      .input('userId', sql.Int, req.user.userId)
      .query(`
        SELECT * FROM Vendors
        WHERE userId = @userId
      `);

    await pool.close();

    if (result.recordset.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Vendor profile not found.'
      });
    }

    const vendor = result.recordset[0];

    // Check vendor status
    if (vendor.approvalStatus !== 'approved') {
      return res.status(403).json({
        success: false,
        message: `Vendor account is ${vendor.approvalStatus}. Cannot perform this action.`
      });
    }

    // Attach vendor to request
    req.vendor = vendor;
    next();

  } catch (error) {
    console.error('Vendor authorization error:', error);
    return res.status(500).json({
      success: false,
      message: 'Authorization error occurred.'
    });
  }
};

// Check if user owns the resource
const authorizeOwner = (resourceType) => {
  return async (req, res, next) => {
    try {
      if (!req.user) {
        return res.status(401).json({
          success: false,
          message: 'Authentication required.'
        });
      }

      // Admin can access any resource
      if (req.user.role === 'admin') {
        return next();
      }

      const resourceId = parseInt(req.params[`${resourceType}Id`]);
      
      if (!resourceId) {
        return res.status(400).json({
          success: false,
          message: 'Invalid resource ID.'
        });
      }

      const pool = await sql.connect(config);
      let result;
      let isOwner = false;

      switch (resourceType) {
        case 'product':
          result = await pool.request()
            .input('productId', sql.Int, resourceId)
            .query(`
              SELECT p.*, v.userId as vendorUserId
              FROM Products p
              INNER JOIN Vendors v ON p.vendorId = v.vendorId
              WHERE p.productId = @productId
            `);
          isOwner = result.recordset.length > 0 && result.recordset[0].vendorUserId === req.user.userId;
          break;

        case 'order':
          result = await pool.request()
            .input('orderId', sql.Int, resourceId)
            .query(`SELECT * FROM Orders WHERE orderId = @orderId`);
          isOwner = result.recordset.length > 0 && result.recordset[0].userId === req.user.userId;
          break;

        case 'review':
          result = await pool.request()
            .input('reviewId', sql.Int, resourceId)
            .query(`SELECT * FROM Reviews WHERE reviewId = @reviewId`);
          isOwner = result.recordset.length > 0 && result.recordset[0].userId === req.user.userId;
          break;

        case 'address':
          result = await pool.request()
            .input('addressId', sql.Int, resourceId)
            .query(`SELECT * FROM Addresses WHERE addressId = @addressId`);
          isOwner = result.recordset.length > 0 && result.recordset[0].userId === req.user.userId;
          break;

        default:
          await pool.close();
          return res.status(400).json({
            success: false,
            message: 'Invalid resource type.'
          });
      }

      await pool.close();

      if (result.recordset.length === 0) {
        return res.status(404).json({
          success: false,
          message: `${resourceType.charAt(0).toUpperCase() + resourceType.slice(1)} not found.`
        });
      }

      if (!isOwner) {
        return res.status(403).json({
          success: false,
          message: 'Access denied. You do not own this resource.'
        });
      }

      next();

    } catch (error) {
      console.error('Owner authorization error:', error);
      return res.status(500).json({
        success: false,
        message: 'Authorization error occurred.'
      });
    }
  };
};

// Rate limiting middleware
const rateLimit = (windowMs, maxRequests) => {
  const requests = new Map();

  return (req, res, next) => {
    const identifier = req.user ? req.user.userId : req.ip;
    const now = Date.now();
    const windowStart = now - windowMs;

    // Get existing requests
    if (!requests.has(identifier)) {
      requests.set(identifier, []);
    }

    const userRequests = requests.get(identifier);

    // Filter out old requests
    const recentRequests = userRequests.filter(timestamp => timestamp > windowStart);
    requests.set(identifier, recentRequests);

    // Check if limit exceeded
    if (recentRequests.length >= maxRequests) {
      return res.status(429).json({
        success: false,
        message: 'Too many requests. Please try again later.'
      });
    }

    // Add current request
    recentRequests.push(now);
    next();
  };
};

module.exports = {
  authenticate,
  optionalAuth,
  authorize,
  authorizeVendor,
  authorizeOwner,
  rateLimit
};