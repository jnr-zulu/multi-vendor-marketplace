const express = require('express');
const router = express.Router();
const { body, param, query } = require('express-validator');
const adminController = require('../controllers/adminController');
const { authenticate, authorize } = require('../middleware/auth');

// All routes require admin authentication
router.use(authenticate);
router.use(authorize('admin'));

// Dashboard & Analytics
router.get('/dashboard/stats', adminController.getDashboardStats);
router.get('/dashboard/analytics', [
  query('startDate').optional().isISO8601(),
  query('endDate').optional().isISO8601(),
  query('groupBy').optional().isIn(['day', 'week', 'month'])
], adminController.getAnalytics);
router.get('/dashboard/revenue', [
  query('startDate').optional().isISO8601(),
  query('endDate').optional().isISO8601()
], adminController.getRevenueReport);

// User Management
router.get('/users', [
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 100 }),
  query('role').optional().isIn(['customer', 'vendor', 'admin']),
  query('status').optional().isIn(['active', 'suspended', 'banned']),
  query('search').optional().trim()
], adminController.getUsers);
router.get('/users/:userId', param('userId').isInt(), adminController.getUser);
router.put('/users/:userId', [
  param('userId').isInt(),
  body('firstName').optional().trim(),
  body('lastName').optional().trim(),
  body('email').optional().isEmail(),
  body('accountStatus').optional().isIn(['active', 'suspended', 'banned'])
], adminController.updateUser);
router.delete('/users/:userId', param('userId').isInt(), adminController.deleteUser);
router.put('/users/:userId/role', [
  param('userId').isInt(),
  body('role').isIn(['customer', 'vendor', 'admin'])
], adminController.updateUserRole);
router.put('/users/:userId/suspend', [
  param('userId').isInt(),
  body('reason').trim().notEmpty(),
  body('duration').optional().isInt({ min: 1 })
], adminController.suspendUser);
router.put('/users/:userId/unsuspend', param('userId').isInt(), adminController.unsuspendUser);

// Vendor Management
router.get('/vendors', [
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 100 }),
  query('status').optional().isIn(['pending', 'approved', 'rejected', 'suspended']),
  query('search').optional().trim()
], adminController.getVendors);
router.get('/vendors/:vendorId', param('vendorId').isInt(), adminController.getVendor);
router.put('/vendors/:vendorId/approve', param('vendorId').isInt(), adminController.approveVendor);
router.put('/vendors/:vendorId/reject', [
  param('vendorId').isInt(),
  body('reason').trim().notEmpty()
], adminController.rejectVendor);
router.put('/vendors/:vendorId/suspend', [
  param('vendorId').isInt(),
  body('reason').trim().notEmpty()
], adminController.suspendVendor);
router.get('/vendors/:vendorId/performance', param('vendorId').isInt(), adminController.getVendorPerformance);

// Product Management
router.get('/products', [
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 100 }),
  query('status').optional().isIn(['active', 'inactive', 'pending_approval', 'rejected']),
  query('vendorId').optional().isInt(),
  query('categoryId').optional().isInt(),
  query('search').optional().trim()
], adminController.getProducts);
router.get('/products/:productId', param('productId').isInt(), adminController.getProduct);
router.put('/products/:productId/approve', param('productId').isInt(), adminController.approveProduct);
router.put('/products/:productId/reject', [
  param('productId').isInt(),
  body('reason').trim().notEmpty()
], adminController.rejectProduct);
router.delete('/products/:productId', param('productId').isInt(), adminController.deleteProduct);
router.put('/products/:productId/feature', param('productId').isInt(), adminController.featureProduct);

// Category Management
router.get('/categories', adminController.getCategories);
router.get('/categories/:categoryId', param('categoryId').isInt(), adminController.getCategory);
router.post('/categories', [
  body('categoryName').trim().notEmpty().isLength({ max: 100 }),
  body('slug').trim().notEmpty(),
  body('parentCategoryId').optional().isInt(),
  body('description').optional().trim()
], adminController.createCategory);
router.put('/categories/:categoryId', [
  param('categoryId').isInt(),
  body('categoryName').optional().trim().isLength({ max: 100 }),
  body('slug').optional().trim(),
  body('parentCategoryId').optional().isInt(),
  body('description').optional().trim()
], adminController.updateCategory);
router.delete('/categories/:categoryId', param('categoryId').isInt(), adminController.deleteCategory);

// Order Management
router.get('/orders', [
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 100 }),
  query('status').optional().isString(),
  query('vendorId').optional().isInt(),
  query('userId').optional().isInt(),
  query('startDate').optional().isISO8601(),
  query('endDate').optional().isISO8601()
], adminController.getOrders);
router.get('/orders/:orderId', param('orderId').isInt(), adminController.getOrder);
router.put('/orders/:orderId/status', [
  param('orderId').isInt(),
  body('status').isIn(['pending', 'processing', 'shipped', 'delivered', 'cancelled'])
], adminController.updateOrderStatus);

// Review Management
router.get('/reviews', [
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 100 }),
  query('status').optional().isIn(['pending', 'approved', 'rejected']),
  query('rating').optional().isInt({ min: 1, max: 5 })
], adminController.getReviews);
router.put('/reviews/:reviewId/approve', param('reviewId').isInt(), adminController.approveReview);
router.put('/reviews/:reviewId/reject', param('reviewId').isInt(), adminController.rejectReview);
router.delete('/reviews/:reviewId', param('reviewId').isInt(), adminController.deleteReview);

// Return/Refund Management
router.get('/returns', [
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 100 }),
  query('status').optional().isIn(['pending', 'approved', 'rejected', 'completed'])
], adminController.getReturns);
router.get('/returns/:returnId', param('returnId').isInt(), adminController.getReturn);
router.put('/returns/:returnId/resolve', [
  param('returnId').isInt(),
  body('resolution').isIn(['approved', 'rejected']),
  body('notes').optional().trim()
], adminController.resolveReturn);

// Commission & Payments
router.get('/commissions/settings', adminController.getCommissionSettings);
router.put('/commissions/settings', [
  body('defaultRate').isFloat({ min: 0, max: 100 }),
  body('categoryRates').optional().isArray()
], adminController.updateCommissionSettings);
router.get('/payments/pending', [
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 100 })
], adminController.getPendingPayments);
router.post('/payments/process', [
  body('vendorId').isInt(),
  body('amount').isFloat({ min: 0.01 }),
  body('paymentMethod').isIn(['bank_transfer', 'paypal'])
], adminController.processPayment);
router.get('/payments/history', [
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 100 }),
  query('vendorId').optional().isInt()
], adminController.getPaymentHistory);

// Coupon Management
router.get('/coupons', [
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 100 }),
  query('status').optional().isIn(['active', 'expired', 'disabled'])
], adminController.getCoupons);
router.post('/coupons', [
  body('couponCode').trim().notEmpty().isLength({ max: 50 }),
  body('discountType').isIn(['percentage', 'fixed']),
  body('discountValue').isFloat({ min: 0 }),
  body('minPurchaseAmount').optional().isFloat({ min: 0 }),
  body('maxDiscountAmount').optional().isFloat({ min: 0 }),
  body('usageLimit').optional().isInt({ min: 1 }),
  body('validFrom').isISO8601(),
  body('validUntil').isISO8601()
], adminController.createCoupon);
router.put('/coupons/:couponId', [
  param('couponId').isInt(),
  body('discountType').optional().isIn(['percentage', 'fixed']),
  body('discountValue').optional().isFloat({ min: 0 }),
  body('minPurchaseAmount').optional().isFloat({ min: 0 }),
  body('validFrom').optional().isISO8601(),
  body('validUntil').optional().isISO8601()
], adminController.updateCoupon);
router.delete('/coupons/:couponId', param('couponId').isInt(), adminController.deleteCoupon);

// Site Settings
router.get('/settings', adminController.getSettings);
router.put('/settings', [
  body('siteName').optional().trim(),
  body('siteDescription').optional().trim(),
  body('contactEmail').optional().isEmail(),
  body('supportEmail').optional().isEmail(),
  body('currency').optional().trim(),
  body('taxRate').optional().isFloat({ min: 0, max: 100 }),
  body('maintenanceMode').optional().isBoolean()
], adminController.updateSettings);

// Reports
router.get('/reports/sales', [
  query('startDate').isISO8601(),
  query('endDate').isISO8601(),
  query('groupBy').optional().isIn(['day', 'week', 'month']),
  query('vendorId').optional().isInt()
], adminController.getSalesReport);
router.get('/reports/products', [
  query('startDate').optional().isISO8601(),
  query('endDate').optional().isISO8601(),
  query('sortBy').optional().isIn(['sales', 'revenue', 'views'])
], adminController.getProductReport);
router.get('/reports/vendors', [
  query('startDate').optional().isISO8601(),
  query('endDate').optional().isISO8601()
], adminController.getVendorReport);
router.get('/reports/customers', [
  query('startDate').optional().isISO8601(),
  query('endDate').optional().isISO8601()
], adminController.getCustomerReport);

// Activity Logs
router.get('/logs/activity', [
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 100 }),
  query('userId').optional().isInt(),
  query('action').optional().trim(),
  query('startDate').optional().isISO8601(),
  query('endDate').optional().isISO8601()
], adminController.getActivityLogs);

// System Health
router.get('/system/health', adminController.getSystemHealth);
router.get('/system/stats', adminController.getSystemStats);

module.exports = router;