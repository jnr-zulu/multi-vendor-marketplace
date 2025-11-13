const express = require('express');
const router = express.Router();
const { body, param, query } = require('express-validator');
const vendorController = require('../controllers/vendorController');
const { authenticate, authorize } = require('../middleware/auth');
const upload = require('../middleware/upload');

// Validation middleware
const registerVendorValidation = [
  body('businessName')
    .trim()
    .notEmpty()
    .withMessage('Business name is required')
    .isLength({ max: 100 }),
  body('businessEmail')
    .isEmail()
    .normalizeEmail()
    .withMessage('Valid business email is required'),
  body('businessPhone')
    .isMobilePhone()
    .withMessage('Valid business phone is required'),
  body('businessAddress')
    .trim()
    .notEmpty()
    .withMessage('Business address is required'),
  body('businessDescription')
    .optional()
    .trim()
    .isLength({ max: 1000 }),
  body('taxId')
    .optional()
    .trim()
    .isLength({ max: 50 })
];

const productValidation = [
  body('productName')
    .trim()
    .notEmpty()
    .isLength({ max: 200 })
    .withMessage('Product name is required'),
  body('sku')
    .trim()
    .notEmpty()
    .isLength({ max: 50 })
    .withMessage('SKU is required'),
  body('description')
    .trim()
    .notEmpty()
    .withMessage('Description is required'),
  body('price')
    .isFloat({ min: 0 })
    .withMessage('Valid price is required'),
  body('stockQuantity')
    .isInt({ min: 0 })
    .withMessage('Valid stock quantity is required'),
  body('categoryId')
    .isInt()
    .withMessage('Valid category is required'),
  body('specifications')
    .optional()
    .isJSON()
];

// Public routes
router.get('/', vendorController.getAllVendors);
router.get('/:vendorId', param('vendorId').isInt(), vendorController.getVendor);
router.get('/:vendorId/products', [
  param('vendorId').isInt(),
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 100 })
], vendorController.getVendorProducts);

// Vendor registration (requires authentication as user)
router.post('/register', authenticate, registerVendorValidation, vendorController.registerVendor);

// Protected vendor routes
router.use(authenticate);
router.use(authorize('vendor', 'admin'));

// Vendor dashboard
router.get('/dashboard/stats', vendorController.getDashboardStats);
router.get('/dashboard/recent-orders', vendorController.getRecentOrders);
router.get('/dashboard/sales-analytics', [
  query('startDate').optional().isISO8601(),
  query('endDate').optional().isISO8601(),
  query('groupBy').optional().isIn(['day', 'week', 'month'])
], vendorController.getSalesAnalytics);

// Vendor profile management
router.get('/profile', vendorController.getVendorProfile);
router.put('/profile', [
  body('businessName').optional().trim().isLength({ max: 100 }),
  body('businessEmail').optional().isEmail(),
  body('businessPhone').optional().isMobilePhone(),
  body('businessAddress').optional().trim(),
  body('businessDescription').optional().trim().isLength({ max: 1000 })
], vendorController.updateVendorProfile);
router.post('/profile/logo', upload.single('logo'), vendorController.uploadLogo);
router.post('/profile/banner', upload.single('banner'), vendorController.uploadBanner);

// Product management
router.get('/products', [
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 100 }),
  query('status').optional().isIn(['active', 'inactive', 'out_of_stock'])
], vendorController.getProducts);
router.get('/products/:productId', param('productId').isInt(), vendorController.getProduct);
router.post('/products', productValidation, vendorController.createProduct);
router.put('/products/:productId', [
  param('productId').isInt(),
  ...productValidation
], vendorController.updateProduct);
router.delete('/products/:productId', param('productId').isInt(), vendorController.deleteProduct);
router.post('/products/:productId/images', [
  param('productId').isInt(),
  upload.array('images', 10)
], vendorController.uploadProductImages);
router.delete('/products/:productId/images/:imageId', [
  param('productId').isInt(),
  param('imageId').isInt()
], vendorController.deleteProductImage);
router.put('/products/:productId/stock', [
  param('productId').isInt(),
  body('stockQuantity').isInt({ min: 0 })
], vendorController.updateStock);

// Order management
router.get('/orders', [
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 100 }),
  query('status').optional().isString(),
  query('startDate').optional().isISO8601(),
  query('endDate').optional().isISO8601()
], vendorController.getOrders);
router.get('/orders/:orderId', param('orderId').isInt(), vendorController.getOrder);
router.put('/orders/:orderId/status', [
  param('orderId').isInt(),
  body('status').isIn(['processing', 'shipped', 'delivered']),
  body('trackingNumber').optional().trim()
], vendorController.updateOrderStatus);

// Product questions
router.get('/questions', [
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 100 }),
  query('answered').optional().isBoolean()
], vendorController.getQuestions);
router.post('/questions/:questionId/answer', [
  param('questionId').isInt(),
  body('answerText').trim().notEmpty().isLength({ max: 1000 })
], vendorController.answerQuestion);

// Reviews
router.get('/reviews', [
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 100 }),
  query('rating').optional().isInt({ min: 1, max: 5 })
], vendorController.getReviews);
router.post('/reviews/:reviewId/respond', [
  param('reviewId').isInt(),
  body('responseText').trim().notEmpty().isLength({ max: 500 })
], vendorController.respondToReview);

// Return/Refund management
router.get('/returns', [
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 100 }),
  query('status').optional().isIn(['pending', 'approved', 'rejected', 'completed'])
], vendorController.getReturns);
router.put('/returns/:returnId/status', [
  param('returnId').isInt(),
  body('status').isIn(['approved', 'rejected']),
  body('notes').optional().trim()
], vendorController.updateReturnStatus);

// Financial reports
router.get('/financial/summary', [
  query('startDate').optional().isISO8601(),
  query('endDate').optional().isISO8601()
], vendorController.getFinancialSummary);
router.get('/financial/transactions', [
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 100 }),
  query('type').optional().isIn(['sale', 'refund', 'commission', 'withdrawal'])
], vendorController.getTransactions);
router.post('/financial/withdrawal', [
  body('amount').isFloat({ min: 0.01 }),
  body('paymentMethod').isIn(['bank_transfer', 'paypal'])
], vendorController.requestWithdrawal);

// Shipping settings
router.get('/shipping/settings', vendorController.getShippingSettings);
router.put('/shipping/settings', [
  body('shippingMethods').isArray(),
  body('freeShippingThreshold').optional().isFloat({ min: 0 }),
  body('processingTime').optional().isInt({ min: 1 })
], vendorController.updateShippingSettings);

module.exports = router;