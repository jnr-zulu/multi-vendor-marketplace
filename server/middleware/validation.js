const { validationResult } = require('express-validator');
const { formatValidationErrors } = require('./errorHandler');

/**
 * Validation Middleware
 * Handles request validation and returns formatted errors
 */

// Validate request and handle errors
const validate = (req, res, next) => {
  const errors = validationResult(req);
  
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: formatValidationErrors(errors)
    });
  }
  
  next();
};

// Custom validators
const customValidators = {
  // Check if value is a valid phone number
  isValidPhone: (value) => {
    const phoneRegex = /^[+]?[(]?[0-9]{1,4}[)]?[-\s.]?[(]?[0-9]{1,4}[)]?[-\s.]?[0-9]{1,9}$/;
    return phoneRegex.test(value);
  },

  // Check if value is a valid password (min 8 chars, 1 uppercase, 1 lowercase, 1 number, 1 special char)
  isStrongPassword: (value) => {
    const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;
    return passwordRegex.test(value);
  },

  // Check if value is a valid URL
  isValidUrl: (value) => {
    try {
      new URL(value);
      return true;
    } catch {
      return false;
    }
  },

  // Check if value is a valid slug
  isValidSlug: (value) => {
    const slugRegex = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
    return slugRegex.test(value);
  },

  // Check if value is a valid hex color
  isValidColor: (value) => {
    const colorRegex = /^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/;
    return colorRegex.test(value);
  },

  // Check if date is in the future
  isFutureDate: (value) => {
    const inputDate = new Date(value);
    const now = new Date();
    return inputDate > now;
  },

  // Check if date is in the past
  isPastDate: (value) => {
    const inputDate = new Date(value);
    const now = new Date();
    return inputDate < now;
  },

  // Check if value is a valid price
  isValidPrice: (value) => {
    const price = parseFloat(value);
    return !isNaN(price) && price >= 0 && /^\d+(\.\d{1,2})?$/.test(value);
  },

  // Check if value is a valid percentage
  isValidPercentage: (value) => {
    const percentage = parseFloat(value);
    return !isNaN(percentage) && percentage >= 0 && percentage <= 100;
  },

  // Check if value is a valid quantity
  isValidQuantity: (value) => {
    const quantity = parseInt(value);
    return Number.isInteger(quantity) && quantity > 0;
  },

  // Check if file extension is allowed
  isAllowedFileType: (filename, allowedTypes) => {
    const extension = filename.split('.').pop().toLowerCase();
    return allowedTypes.includes(extension);
  },

  // Check if coordinates are valid
  isValidCoordinates: (lat, lng) => {
    const latitude = parseFloat(lat);
    const longitude = parseFloat(lng);
    return (
      !isNaN(latitude) &&
      !isNaN(longitude) &&
      latitude >= -90 &&
      latitude <= 90 &&
      longitude >= -180 &&
      longitude <= 180
    );
  }
};

// Sanitization helpers
const sanitize = {
  // Remove HTML tags from string
  stripHtml: (value) => {
    return value.replace(/<[^>]*>/g, '');
  },

  // Escape HTML special characters
  escapeHtml: (value) => {
    const map = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#x27;',
      '/': '&#x2F;'
    };
    return value.replace(/[&<>"'/]/g, (char) => map[char]);
  },

  // Normalize whitespace
  normalizeWhitespace: (value) => {
    return value.trim().replace(/\s+/g, ' ');
  },

  // Convert to slug
  toSlug: (value) => {
    return value
      .toLowerCase()
      .trim()
      .replace(/[^\w\s-]/g, '')
      .replace(/[\s_-]+/g, '-')
      .replace(/^-+|-+$/g, '');
  },

  // Format phone number
  formatPhone: (value) => {
    return value.replace(/\D/g, '');
  },

  // Format price to 2 decimal places
  formatPrice: (value) => {
    return parseFloat(value).toFixed(2);
  }
};

// Common validation chains
const commonValidations = {
  email: (fieldName = 'email') => {
    return [
      body(fieldName)
        .trim()
        .notEmpty().withMessage(`${fieldName} is required`)
        .isEmail().withMessage('Invalid email address')
        .normalizeEmail()
    ];
  },

  password: (fieldName = 'password') => {
    return [
      body(fieldName)
        .notEmpty().withMessage(`${fieldName} is required`)
        .isLength({ min: 8 }).withMessage('Password must be at least 8 characters')
        .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/)
        .withMessage('Password must contain uppercase, lowercase, number and special character')
    ];
  },

  phone: (fieldName = 'phone') => {
    return [
      body(fieldName)
        .trim()
        .notEmpty().withMessage(`${fieldName} is required`)
        .custom(customValidators.isValidPhone)
        .withMessage('Invalid phone number')
    ];
  },

  price: (fieldName = 'price') => {
    return [
      body(fieldName)
        .notEmpty().withMessage(`${fieldName} is required`)
        .custom(customValidators.isValidPrice)
        .withMessage('Invalid price format')
    ];
  },

  url: (fieldName = 'url') => {
    return [
      body(fieldName)
        .trim()
        .notEmpty().withMessage(`${fieldName} is required`)
        .custom(customValidators.isValidUrl)
        .withMessage('Invalid URL')
    ];
  }
};

module.exports = {
  validate,
  customValidators,
  sanitize,
  commonValidations
};