// server/utils/logger.js

const winston = require('winston');
const path = require('path');
const fs = require('fs');

// Ensure logs directory exists
const logsDir = path.join(__dirname, '../logs');
if (!fs.existsSync(logsDir)) {
  fs.mkdirSync(logsDir, { recursive: true });
}

// Define log format
const logFormat = winston.format.combine(
  winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
  winston.format.errors({ stack: true }),
  winston.format.splat(),
  winston.format.json()
);

// Define console log format (more readable for development)
const consoleFormat = winston.format.combine(
  winston.format.colorize(),
  winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
  winston.format.printf(({ timestamp, level, message, ...meta }) => {
    let msg = `${timestamp} [${level}]: ${message}`;
    
    // Add metadata if exists
    if (Object.keys(meta).length > 0) {
      msg += `\n${JSON.stringify(meta, null, 2)}`;
    }
    
    return msg;
  })
);

// Create logger instance
const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: logFormat,
  defaultMeta: { service: 'multi-vendor-marketplace' },
  transports: [
    // Write all logs to combined.log
    new winston.transports.File({
      filename: path.join(logsDir, 'combined.log'),
      maxsize: 5242880, // 5MB
      maxFiles: 5
    }),
    
    // Write error logs to error.log
    new winston.transports.File({
      filename: path.join(logsDir, 'error.log'),
      level: 'error',
      maxsize: 5242880, // 5MB
      maxFiles: 5
    }),
    
    // Write warning logs to warnings.log
    new winston.transports.File({
      filename: path.join(logsDir, 'warnings.log'),
      level: 'warn',
      maxsize: 5242880, // 5MB
      maxFiles: 3
    })
  ],
  
  // Handle exceptions and rejections
  exceptionHandlers: [
    new winston.transports.File({
      filename: path.join(logsDir, 'exceptions.log'),
      maxsize: 5242880,
      maxFiles: 3
    })
  ],
  
  rejectionHandlers: [
    new winston.transports.File({
      filename: path.join(logsDir, 'rejections.log'),
      maxsize: 5242880,
      maxFiles: 3
    })
  ]
});

// Add console transport in development
if (process.env.NODE_ENV !== 'production') {
  logger.add(new winston.transports.Console({
    format: consoleFormat
  }));
}

// Create a stream object for Morgan HTTP logger
logger.stream = {
  write: (message) => {
    logger.info(message.trim());
  }
};

// Custom logging methods for specific use cases

/**
 * Log HTTP request
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 */
logger.logRequest = (req, res) => {
  logger.info('HTTP Request', {
    method: req.method,
    url: req.url,
    ip: req.ip,
    userAgent: req.get('user-agent'),
    userId: req.user?._id,
    statusCode: res.statusCode,
    responseTime: res.get('X-Response-Time')
  });
};

/**
 * Log database query
 * @param {string} operation - Database operation
 * @param {string} collection - Collection name
 * @param {Object} query - Query object
 * @param {number} duration - Query duration in ms
 */
logger.logQuery = (operation, collection, query, duration) => {
  logger.debug('Database Query', {
    operation,
    collection,
    query: JSON.stringify(query),
    duration: `${duration}ms`
  });
};

/**
 * Log authentication event
 * @param {string} event - Event type (login, logout, register, etc.)
 * @param {string} userId - User ID
 * @param {string} email - User email
 * @param {boolean} success - Whether event was successful
 * @param {string} message - Additional message
 */
logger.logAuth = (event, userId, email, success, message = '') => {
  const level = success ? 'info' : 'warn';
  
  logger.log(level, `Authentication: ${event}`, {
    event,
    userId,
    email,
    success,
    message
  });
};

/**
 * Log payment transaction
 * @param {string} transactionId - Transaction ID
 * @param {string} userId - User ID
 * @param {number} amount - Transaction amount
 * @param {string} status - Transaction status
 * @param {string} method - Payment method
 */
logger.logPayment = (transactionId, userId, amount, status, method) => {
  logger.info('Payment Transaction', {
    transactionId,
    userId,
    amount,
    status,
    method,
    timestamp: new Date().toISOString()
  });
};

/**
 * Log order event
 * @param {string} event - Event type (created, updated, cancelled, etc.)
 * @param {string} orderId - Order ID
 * @param {string} userId - User ID
 * @param {Object} details - Additional details
 */
logger.logOrder = (event, orderId, userId, details = {}) => {
  logger.info(`Order: ${event}`, {
    event,
    orderId,
    userId,
    ...details
  });
};

/**
 * Log security event
 * @param {string} event - Event type
 * @param {string} userId - User ID
 * @param {string} ip - IP address
 * @param {Object} details - Additional details
 */
logger.logSecurity = (event, userId, ip, details = {}) => {
  logger.warn('Security Event', {
    event,
    userId,
    ip,
    timestamp: new Date().toISOString(),
    ...details
  });
};

/**
 * Log system event
 * @param {string} event - Event type
 * @param {Object} details - Event details
 */
logger.logSystem = (event, details = {}) => {
  logger.info('System Event', {
    event,
    ...details,
    timestamp: new Date().toISOString()
  });
};

/**
 * Log email event
 * @param {string} to - Recipient email
 * @param {string} subject - Email subject
 * @param {boolean} success - Whether email was sent successfully
 * @param {string} error - Error message if failed
 */
logger.logEmail = (to, subject, success, error = null) => {
  const level = success ? 'info' : 'error';
  
  logger.log(level, 'Email', {
    to,
    subject,
    success,
    error,
    timestamp: new Date().toISOString()
  });
};

/**
 * Log API error
 * @param {Error} error - Error object
 * @param {Object} req - Express request object
 * @param {string} context - Error context
 */
logger.logApiError = (error, req, context = '') => {
  logger.error('API Error', {
    context,
    message: error.message,
    stack: error.stack,
    statusCode: error.statusCode || 500,
    method: req?.method,
    url: req?.url,
    userId: req?.user?._id,
    ip: req?.ip,
    body: req?.body,
    params: req?.params,
    query: req?.query
  });
};

/**
 * Log file upload
 * @param {string} userId - User ID
 * @param {string} filename - Uploaded filename
 * @param {number} size - File size in bytes
 * @param {string} mimetype - File MIME type
 * @param {boolean} success - Whether upload was successful
 */
logger.logFileUpload = (userId, filename, size, mimetype, success) => {
  const level = success ? 'info' : 'error';
  
  logger.log(level, 'File Upload', {
    userId,
    filename,
    size,
    mimetype,
    success,
    timestamp: new Date().toISOString()
  });
};

/**
 * Log vendor activity
 * @param {string} vendorId - Vendor ID
 * @param {string} activity - Activity description
 * @param {Object} details - Additional details
 */
logger.logVendor = (vendorId, activity, details = {}) => {
  logger.info('Vendor Activity', {
    vendorId,
    activity,
    ...details,
    timestamp: new Date().toISOString()
  });
};

/**
 * Log performance metric
 * @param {string} metric - Metric name
 * @param {number} value - Metric value
 * @param {string} unit - Metric unit
 * @param {Object} metadata - Additional metadata
 */
logger.logMetric = (metric, value, unit, metadata = {}) => {
  logger.info('Performance Metric', {
    metric,
    value,
    unit,
    ...metadata,
    timestamp: new Date().toISOString()
  });
};

/**
 * Log cache operation
 * @param {string} operation - Operation type (hit, miss, set, delete)
 * @param {string} key - Cache key
 * @param {number} ttl - Time to live (for set operations)
 */
logger.logCache = (operation, key, ttl = null) => {
  logger.debug('Cache Operation', {
    operation,
    key,
    ttl,
    timestamp: new Date().toISOString()
  });
};

/**
 * Log background job
 * @param {string} jobName - Job name
 * @param {string} status - Job status (started, completed, failed)
 * @param {number} duration - Job duration in ms
 * @param {Object} result - Job result
 */
logger.logJob = (jobName, status, duration = null, result = {}) => {
  const level = status === 'failed' ? 'error' : 'info';
  
  logger.log(level, 'Background Job', {
    jobName,
    status,
    duration: duration ? `${duration}ms` : null,
    result,
    timestamp: new Date().toISOString()
  });
};

// Export logger
module.exports = logger;