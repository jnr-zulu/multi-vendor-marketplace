const express = require('express');
const router = express.Router();
const { body, param, query } = require('express-validator');
const orderController = require('../controllers/orderController');
const { authenticate } = require('../middleware/auth');

// Validation middleware
const createOrderValidation = [
  body('items').isArray({ min: 1 }).withMessage('Order must contain at least one item'),
  body('items.*.productId').isInt().withMessage('Valid product ID is required'),
  body('items.*.quantity').isInt({ min: 1 }).withMessage('Quantity must be at least 1'),
  body('items.*.price').isFloat({ min: 0 }).withMessage('Valid price is required'),
  body('shippingAddressId').isInt().withMessage('Valid shipping address is required'),
  body('billingAddressId').optional().isInt(),
  body('paymentMethod').isIn(['credit_card', 'debit_card', 'paypal', 'bank_transfer', 'cash_on_delivery']).withMessage('Valid payment method is required'),
  body('shippingMethod').optional().isString(),
  body('couponCode').optional().trim().isLength({ max: 50 })
];

const updateOrderStatusValidation = [
  body('status').isIn(['pending', 'processing', 'shipped', 'delivered', 'cancelled']).withMessage('Invalid order status')
];

// All routes require authentication
router.use(authenticate);

// Order routes
router.post('/', createOrderValidation, orderController.createOrder);
router.get('/', [
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 100 }),
  query('status').optional().isString()
], orderController.getOrders);
router.get('/:orderId', param('orderId').isInt(), orderController.getOrder);
router.put('/:orderId/cancel', param('orderId').isInt(), orderController.cancelOrder);

// Order tracking
router.get('/:orderId/tracking', param('orderId').isInt(), orderController.getOrderTracking);

// Invoice
router.get('/:orderId/invoice', param('orderId').isInt(), orderController.getInvoice);

// Return/Refund request
router.post('/:orderId/return', [
  param('orderId').isInt(),
  body('items').isArray({ min: 1 }),
  body('items.*.orderItemId').isInt(),
  body('items.*.quantity').isInt({ min: 1 }),
  body('reason').trim().notEmpty().isLength({ max: 500 }),
  body('returnType').isIn(['refund', 'exchange'])
], orderController.requestReturn);

// Confirm delivery
router.put('/:orderId/confirm-delivery', param('orderId').isInt(), orderController.confirmDelivery);

// Validate coupon
router.post('/validate-coupon', [
  body('couponCode').trim().notEmpty(),
  body('subtotal').isFloat({ min: 0 })
], orderController.validateCoupon);

// Calculate shipping
router.post('/calculate-shipping', [
  body('items').isArray({ min: 1 }),
  body('shippingAddressId').isInt(),
  body('shippingMethod').optional().isString()
], orderController.calculateShipping);

module.exports = router;