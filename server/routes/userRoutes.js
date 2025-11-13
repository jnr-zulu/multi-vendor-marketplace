const express = require('express');
const router = express.Router();
const { body, param, query } = require('express-validator');
const userController = require('../controllers/userController');
console.log('userController methods:', Object.getOwnPropertyNames(Object.getPrototypeOf(userController)));
const { authenticate, authorize } = require('../middleware/auth');
const { authMiddleware } = require('../middleware/authMiddleware');
const upload = require('../middleware/upload');

// Validation middleware
const updateProfileValidation = [
  body('firstName')
    .optional()
    .trim()
    .isLength({ max: 50 })
    .withMessage('First name must not exceed 50 characters'),
  body('lastName')
    .optional()
    .trim()
    .isLength({ max: 50 })
    .withMessage('Last name must not exceed 50 characters'),
  body('phoneNumber')
    .optional()
    .isMobilePhone()
    .withMessage('Valid phone number is required'),
  body('dateOfBirth')
    .optional()
    .isISO8601()
    .withMessage('Valid date is required')
];

const addressValidation = [
  body('addressType')
    .isIn(['shipping', 'billing'])
    .withMessage('Address type must be shipping or billing'),
  body('fullName')
    .trim()
    .notEmpty()
    .withMessage('Full name is required'),
  body('phoneNumber')
    .isMobilePhone()
    .withMessage('Valid phone number is required'),
  body('addressLine1')
    .trim()
    .notEmpty()
    .withMessage('Address line 1 is required'),
  body('city')
    .trim()
    .notEmpty()
    .withMessage('City is required'),
  body('state')
    .trim()
    .notEmpty()
    .withMessage('State/Province is required'),
  body('postalCode')
    .trim()
    .notEmpty()
    .withMessage('Postal code is required'),
  body('country')
    .trim()
    .notEmpty()
    .withMessage('Country is required')
];

// All routes require authentication
router.use(authenticate);

// Profile routes
router.get('/profile', userController.getProfile);
router.put('/profile', updateProfileValidation, userController.updateProfile);
router.post('/profile/avatar', upload.single('avatar'), userController.uploadAvatar);
router.delete('/profile/avatar', userController.deleteAvatar);

// Address routes
router.get('/addresses', userController.getAddresses);
router.get('/addresses/:addressId', param('addressId').isInt(), userController.getAddress);
router.post('/addresses', addressValidation, userController.createAddress);
router.put('/addresses/:addressId', [param('addressId').isInt(), ...addressValidation], userController.updateAddress);
router.delete('/addresses/:addressId', param('addressId').isInt(), userController.deleteAddress);
router.put('/addresses/:addressId/default', param('addressId').isInt(), userController.setDefaultAddress);

// Order history
router.get('/orders', [
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 100 }),
  query('status').optional().isString()
], userController.getOrders);
router.get('/orders/:orderId', param('orderId').isInt(), userController.getOrder);

// Wishlist routes
router.get('/wishlist', userController.getWishlist);
router.post('/wishlist/:productId', param('productId').isInt(), userController.addToWishlist);
router.delete('/wishlist/:productId', param('productId').isInt(), userController.removeFromWishlist);

// Review routes
router.get('/reviews', userController.getUserReviews);
router.post('/reviews', [
  body('orderId').isInt().withMessage('Valid order ID is required'),
  body('productId').isInt().withMessage('Valid product ID is required'),
  body('rating').isInt({ min: 1, max: 5 }).withMessage('Rating must be between 1 and 5'),
  body('reviewText').optional().trim().isLength({ max: 1000 })
], userController.createReview);
router.put('/reviews/:reviewId', [
  param('reviewId').isInt(),
  body('rating').optional().isInt({ min: 1, max: 5 }),
  body('reviewText').optional().trim().isLength({ max: 1000 })
], userController.updateReview);
router.delete('/reviews/:reviewId', param('reviewId').isInt(), userController.deleteReview);

// Notification preferences
router.get('/notifications/preferences', userController.getNotificationPreferences);
router.put('/notifications/preferences', userController.updateNotificationPreferences);

// Account deletion
router.delete(
  '/account',
  authMiddleware,
  [
    body('password').notEmpty().withMessage('Password is required')
  ],
  userController.deleteAccount
);

module.exports = router;