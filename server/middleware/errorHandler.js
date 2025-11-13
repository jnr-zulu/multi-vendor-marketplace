const { Prisma } = require('@prisma/client');

/**
 * Global Error Handler Middleware
 * Handles all types of errors and provides consistent error responses
 */

// Custom error class
class AppError extends Error {
  constructor(message, statusCode) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = true;

    Error.captureStackTrace(this, this.constructor);
  }
}

// Not found handler
const notFound = (req, res, next) => {
  const error = new AppError(`Route not found - ${req.originalUrl}`, 404);
  next(error);
};

// Global error handler
const errorHandler = (err, req, res, next) => {
  let error = { ...err };
  error.message = err.message;
  error.statusCode = err.statusCode || 500;

  // Log error for debugging
  if (process.env.NODE_ENV === 'development') {
    console.error('Error:', err);
  } else {
    // In production, only log operational errors
    if (!err.isOperational) {
      console.error('CRITICAL ERROR:', err);
    }
  }

  // Prisma validation error
  if (err instanceof Prisma.PrismaClientValidationError) {
    error.message = 'Invalid data provided';
    error.statusCode = 400;
  }

  // Prisma known request error
  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    switch (err.code) {
      case 'P2002':
        // Unique constraint violation
        const field = err.meta?.target?.[0] || 'field';
        error.message = `${field.charAt(0).toUpperCase() + field.slice(1)} already exists`;
        error.statusCode = 409;
        break;
      
      case 'P2025':
        // Record not found
        error.message = 'Resource not found';
        error.statusCode = 404;
        break;
      
      case 'P2003':
        // Foreign key constraint violation
        error.message = 'Referenced resource not found';
        error.statusCode = 400;
        break;
      
      case 'P2014':
        // Required relation violation
        error.message = 'Invalid relation between resources';
        error.statusCode = 400;
        break;
      
      default:
        error.message = 'Database operation failed';
        error.statusCode = 500;
    }
  }

  /*// Prisma client initialization error
  if (err instanceof Prisma.PrismaClientInitializationError) {
    error.message = 'Database connection failed';
    error.statusCode = 503;
  }*/

  // Multer file upload errors
  if (err.name === 'MulterError') {
    switch (err.code) {
      case 'LIMIT_FILE_SIZE':
        error.message = 'File size exceeds the allowed limit';
        error.statusCode = 400;
        break;
      
      case 'LIMIT_FILE_COUNT':
        error.message = 'Too many files uploaded';
        error.statusCode = 400;
        break;
      
      case 'LIMIT_UNEXPECTED_FILE':
        error.message = 'Unexpected file field';
        error.statusCode = 400;
        break;
      
      default:
        error.message = 'File upload failed';
        error.statusCode = 400;
    }
  }

  // JWT errors
  if (err.name === 'JsonWebTokenError') {
    error.message = 'Invalid token';
    error.statusCode = 401;
  }

  if (err.name === 'TokenExpiredError') {
    error.message = 'Token expired';
    error.statusCode = 401;
  }

  // Validation errors
  if (err.name === 'ValidationError') {
    error.message = Object.values(err.errors).map(e => e.message).join(', ');
    error.statusCode = 400;
  }

  // Cast errors
  if (err.name === 'CastError') {
    error.message = `Invalid ${err.path}: ${err.value}`;
    error.statusCode = 400;
  }

  // Syntax errors
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    error.message = 'Invalid JSON payload';
    error.statusCode = 400;
  }

  // Payment processing errors
  if (err.type === 'StripeCardError' || err.type === 'PayPalError') {
    error.message = err.message || 'Payment processing failed';
    error.statusCode = 402;
  }

  // Build error response
  const response = {
    success: false,
    message: error.message || 'Internal server error',
    ...(error.statusCode === 500 && process.env.NODE_ENV === 'production' 
      ? { message: 'Something went wrong. Please try again later.' }
      : {}
    )
  };

  // Include stack trace in development
  if (process.env.NODE_ENV === 'development') {
    response.error = err.message;
    response.stack = err.stack;
  }

  // Send error response
  res.status(error.statusCode).json(response);
};

// Async error wrapper
const asyncHandler = (fn) => {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
};

// Validation error formatter
const formatValidationErrors = (errors) => {
  return errors.array().map(error => ({
    field: error.path || error.param,
    message: error.msg,
    value: error.value
  }));
};

module.exports = {
  AppError,
  notFound,
  errorHandler,
  asyncHandler,
  formatValidationErrors
};