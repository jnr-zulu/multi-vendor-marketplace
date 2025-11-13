// server/utils/validators.js

const validator = require('validator');

/**
 * Validate email
 * @param {string} email - Email to validate
 * @returns {boolean} True if valid
 */
const isValidEmail = (email) => {
  if (!email || typeof email !== 'string') return false;
  return validator.isEmail(email);
};

/**
 * Validate password strength
 * @param {string} password - Password to validate
 * @returns {Object} Validation result with isValid and errors
 */
const isValidPassword = (password) => {
  const errors = [];
  
  if (!password || typeof password !== 'string') {
    return { isValid: false, errors: ['Password is required'] };
  }
  
  if (password.length < 8) {
    errors.push('Password must be at least 8 characters long');
  }
  
  if (!/[a-z]/.test(password)) {
    errors.push('Password must contain at least one lowercase letter');
  }
  
  if (!/[A-Z]/.test(password)) {
    errors.push('Password must contain at least one uppercase letter');
  }
  
  if (!/[0-9]/.test(password)) {
    errors.push('Password must contain at least one number');
  }
  
  if (!/[!@#$%^&amp;*(),.?":{}|<>]/.test(password)) {
    errors.push('Password must contain at least one special character');
  }
  
  return {
    isValid: errors.length === 0,
    errors
  };
};

/**
 * Validate phone number
 * @param {string} phone - Phone number to validate
 * @param {string} locale - Locale (default: any)
 * @returns {boolean} True if valid
 */
const isValidPhone = (phone, locale = 'any') => {
  if (!phone || typeof phone !== 'string') return false;
  return validator.isMobilePhone(phone, locale);
};

/**
 * Validate URL
 * @param {string} url - URL to validate
 * @returns {boolean} True if valid
 */
const isValidURL = (url) => {
  if (!url || typeof url !== 'string') return false;
  return validator.isURL(url, {
    protocols: ['http', 'https'],
    require_protocol: true
  });
};

/**
 * Validate MongoDB ObjectId
 * @param {string} id - ID to validate
 * @returns {boolean} True if valid
 */
const isValidObjectId = (id) => {
  if (!id || typeof id !== 'string') return false;
  return validator.isMongoId(id);
};

/**
 * Validate date
 * @param {string} date - Date string to validate
 * @returns {boolean} True if valid
 */
const isValidDate = (date) => {
  if (!date) return false;
  const parsedDate = new Date(date);
  return parsedDate instanceof Date && !isNaN(parsedDate);
};

/**
 * Validate credit card number
 * @param {string} cardNumber - Card number to validate
 * @returns {boolean} True if valid
 */
const isValidCreditCard = (cardNumber) => {
  if (!cardNumber || typeof cardNumber !== 'string') return false;
  return validator.isCreditCard(cardNumber);
};

/**
 * Validate postal code
 * @param {string} postalCode - Postal code to validate
 * @param {string} locale - Locale (e.g., 'US', 'GB')
 * @returns {boolean} True if valid
 */
const isValidPostalCode = (postalCode, locale = 'any') => {
  if (!postalCode || typeof postalCode !== 'string') return false;
  return validator.isPostalCode(postalCode, locale);
};

/**
 * Validate username
 * @param {string} username - Username to validate
 * @returns {Object} Validation result
 */
const isValidUsername = (username) => {
  const errors = [];
  
  if (!username || typeof username !== 'string') {
    return { isValid: false, errors: ['Username is required'] };
  }
  
  if (username.length < 3) {
    errors.push('Username must be at least 3 characters long');
  }
  
  if (username.length > 30) {
    errors.push('Username must be less than 30 characters');
  }
  
  if (!/^[a-zA-Z0-9_-]+$/.test(username)) {
    errors.push('Username can only contain letters, numbers, underscores, and hyphens');
  }
  
  if (/^[0-9]/.test(username)) {
    errors.push('Username cannot start with a number');
  }
  
  return {
    isValid: errors.length === 0,
    errors
  };
};

/**
 * Validate price
 * @param {number} price - Price to validate
 * @returns {Object} Validation result
 */
const isValidPrice = (price) => {
  const errors = [];
  
  if (price === null || price === undefined) {
    return { isValid: false, errors: ['Price is required'] };
  }
  
  if (typeof price !== 'number') {
    errors.push('Price must be a number');
  }
  
  if (price < 0) {
    errors.push('Price cannot be negative');
  }
  
  if (price > 1000000) {
    errors.push('Price is too high');
  }
  
  // Check decimal places
  const decimalPlaces = (price.toString().split('.')[1] || '').length;
  if (decimalPlaces > 2) {
    errors.push('Price can have at most 2 decimal places');
  }
  
  return {
    isValid: errors.length === 0,
    errors
  };
};

/**
 * Validate quantity
 * @param {number} quantity - Quantity to validate
 * @returns {Object} Validation result
 */
const isValidQuantity = (quantity) => {
  const errors = [];
  
  if (quantity === null || quantity === undefined) {
    return { isValid: false, errors: ['Quantity is required'] };
  }
  
  if (!Number.isInteger(quantity)) {
    errors.push('Quantity must be an integer');
  }
  
  if (quantity < 0) {
    errors.push('Quantity cannot be negative');
  }
  
  if (quantity > 10000) {
    errors.push('Quantity is too high');
  }
  
  return {
    isValid: errors.length === 0,
    errors
  };
};

/**
 * Validate rating
 * @param {number} rating - Rating to validate (1-5)
 * @returns {Object} Validation result
 */
const isValidRating = (rating) => {
  const errors = [];
  
  if (rating === null || rating === undefined) {
    return { isValid: false, errors: ['Rating is required'] };
  }
  
  if (typeof rating !== 'number') {
    errors.push('Rating must be a number');
  }
  
  if (rating < 1 || rating > 5) {
    errors.push('Rating must be between 1 and 5');
  }
  
  return {
    isValid: errors.length === 0,
    errors
  };
};

/**
 * Validate file upload
 * @param {Object} file - Multer file object
 * @param {Array} allowedTypes - Allowed MIME types
 * @param {number} maxSize - Maximum file size in bytes
 * @returns {Object} Validation result
 */
const isValidFile = (file, allowedTypes = [], maxSize = 5242880) => {
  const errors = [];
  
  if (!file) {
    return { isValid: false, errors: ['File is required'] };
  }
  
  // Check file type
  if (allowedTypes.length > 0 && !allowedTypes.includes(file.mimetype)) {
    errors.push(`File type must be one of: ${allowedTypes.join(', ')}`);
  }
  
  // Check file size
  if (file.size > maxSize) {
    const maxSizeMB = (maxSize / 1048576).toFixed(2);
    errors.push(`File size must be less than ${maxSizeMB}MB`);
  }
  
  return {
    isValid: errors.length === 0,
    errors
  };
};

/**
 * Validate image file
 * @param {Object} file - Multer file object
 * @returns {Object} Validation result
 */
const isValidImage = (file) => {
  const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];
  const maxSize = 5 * 1024 * 1024; // 5MB
  
  return isValidFile(file, allowedTypes, maxSize);
};

/**
 * Validate coordinates
 * @param {number} lat - Latitude
 * @param {number} lng - Longitude
 * @returns {Object} Validation result
 */
const isValidCoordinates = (lat, lng) => {
  const errors = [];
  
  if (lat === null || lat === undefined) {
    errors.push('Latitude is required');
  } else if (typeof lat !== 'number' || lat < -90 || lat > 90) {
    errors.push('Latitude must be between -90 and 90');
  }
  
  if (lng === null || lng === undefined) {
    errors.push('Longitude is required');
  } else if (typeof lng !== 'number' || lng < -180 || lng > 180) {
    errors.push('Longitude must be between -180 and 180');
  }
  
  return {
    isValid: errors.length === 0,
    errors
  };
};

/**
 * Validate color hex code
 * @param {string} color - Color hex code
 * @returns {boolean} True if valid
 */
const isValidHexColor = (color) => {
  if (!color || typeof color !== 'string') return false;
  return validator.isHexColor(color);
};

/**
 * Validate JSON string
 * @param {string} jsonString - JSON string to validate
 * @returns {boolean} True if valid
 */
const isValidJSON = (jsonString) => {
  if (!jsonString || typeof jsonString !== 'string') return false;
  return validator.isJSON(jsonString);
};

/**
 * Validate array
 * @param {Array} arr - Array to validate
 * @param {number} minLength - Minimum length
 * @param {number} maxLength - Maximum length
 * @returns {Object} Validation result
 */
const isValidArray = (arr, minLength = 0, maxLength = Infinity) => {
  const errors = [];
  
  if (!Array.isArray(arr)) {
    return { isValid: false, errors: ['Value must be an array'] };
  }
  
  if (arr.length < minLength) {
    errors.push(`Array must have at least ${minLength} items`);
  }
  
  if (arr.length > maxLength) {
    errors.push(`Array cannot have more than ${maxLength} items`);
  }
  
  return {
    isValid: errors.length === 0,
    errors
  };
};

/**
 * Validate string length
 * @param {string} str - String to validate
 * @param {number} minLength - Minimum length
 * @param {number} maxLength - Maximum length
 * @returns {Object} Validation result
 */
const isValidStringLength = (str, minLength = 0, maxLength = Infinity) => {
  const errors = [];
  
  if (typeof str !== 'string') {
    return { isValid: false, errors: ['Value must be a string'] };
  }
  
  const trimmedLength = str.trim().length;
  
  if (trimmedLength < minLength) {
    errors.push(`String must be at least ${minLength} characters long`);
  }
  
  if (trimmedLength > maxLength) {
    errors.push(`String cannot be more than ${maxLength} characters long`);
  }
  
  return {
    isValid: errors.length === 0,
    errors
  };
};

/**
 * Sanitize HTML
 * @param {string} html - HTML string to sanitize
 * @returns {string} Sanitized HTML
 */
const sanitizeHTML = (html) => {
  if (!html || typeof html !== 'string') return '';
  
  // Remove script tags and dangerous attributes
  return html
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    .replace(/on\w+\s*=\s*["'][^"']*["']/gi, '')
    .replace(/javascript:/gi, '');
};

/**
 * Validate enum value
 * @param {*} value - Value to validate
 * @param {Array} allowedValues - Allowed values
 * @returns {Object} Validation result
 */
const isValidEnum = (value, allowedValues) => {
  const errors = [];
  
  if (value === null || value === undefined) {
    return { isValid: false, errors: ['Value is required'] };
  }
  
  if (!allowedValues.includes(value)) {
    errors.push(`Value must be one of: ${allowedValues.join(', ')}`);
  }
  
  return {
    isValid: errors.length === 0,
    errors
  };
};

/**
 * Validate discount percentage
 * @param {number} discount - Discount percentage
 * @returns {Object} Validation result
 */
const isValidDiscount = (discount) => {
  const errors = [];
  
  if (discount === null || discount === undefined) {
    return { isValid: false, errors: ['Discount is required'] };
  }
  
  if (typeof discount !== 'number') {
    errors.push('Discount must be a number');
  }
  
  if (discount < 0) {
    errors.push('Discount cannot be negative');
  }
  
  if (discount > 100) {
    errors.push('Discount cannot exceed 100%');
  }
  
  return {
    isValid: errors.length === 0,
    errors
  };
};

module.exports = {
  isValidEmail,
  isValidPassword,
  isValidPhone,
  isValidURL,
  isValidObjectId,
  isValidDate,
  isValidCreditCard,
  isValidPostalCode,
  isValidUsername,
  isValidPrice,
  isValidQuantity,
  isValidRating,
  isValidFile,
  isValidImage,
  isValidCoordinates,
  isValidHexColor,
  isValidJSON,
  isValidArray,
  isValidStringLength,
  sanitizeHTML,
  isValidEnum,
  isValidDiscount
};