const express = require('express');
const router = express.Router();
const { body, param, query } = require('express-validator');
const productController = require('../controllers/productController');
const { authenticate, authorize } = require('../middleware/auth');

// Validation middleware
const searchValidation = [
  query('q').optional().trim().isLength({ min: 1, max: 200 }),
  query('category').optional().isInt(),
  query('minPrice').optional().isFloat({ min: 0 }),
  query('maxPrice').optional().isFloat({ min: 0 }),
  query('rating').optional().isInt({ min: 1, max: 5 }),
  query('inStock').optional().isBoolean(),
  query('sortBy').optional().isIn(['price', 'rating', 'created_at', 'popularity']),
  query('sortOrder').optional().isIn(['asc', 'desc']),
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 100 })
];

// Public routes
router.get('/', searchValidation, productController.searchProducts);
router.get('/featured', productController.getFeaturedProducts);
router.get('/trending', productController.getTrendingProducts);
router.get('/deals', productController.getDealsProducts);
router.get('/categories', productController.getCategories);
router.get('/categories/:categoryId', param('categoryId').isInt(), productController.getCategoryProducts);
router.get('/:productId', param('productId').isInt(), productController.getProduct);
router.get('/:productId/reviews', [
  param('productId').isInt(),
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 100 }),
  query('rating').optional().isInt({ min: 1, max: 5 })
], productController.getProductReviews);
router.get('/:productId/related', param('productId').isInt(), productController.getRelatedProducts);
router.get('/:productId/questions', [
  param('productId').isInt(),
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 100 })
], productController.getProductQuestions);

// Protected routes - customers can ask questions
router.post('/:productId/questions', [
  authenticate,
  param('productId').isInt(),
  body('questionText').trim().notEmpty().isLength({ max: 500 })
], productController.askQuestion);

// Check stock availability
router.post('/check-stock', [
  body('items').isArray({ min: 1 }),
  body('items.*.productId').isInt(),
  body('items.*.quantity').isInt({ min: 1 })
], productController.checkStock);

module.exports = router;