// server/controllers/productController.js
const db = require('../config/database');
const { validationResult } = require('express-validator');

class ProductController {
  // Get all products with filters and pagination
  async getAllProducts(req, res) {
    try {
      const {
        page = 1,
        limit = 20,
        category,
        minPrice,
        maxPrice,
        search,
        sortBy = 'created_at',
        sortOrder = 'DESC',
        status = 'active'
      } = req.query;

      const offset = (page - 1) * limit;

      let query = `
        SELECT p.product_id, p.vendor_id, p.product_name, p.slug, p.description,
               p.base_price, p.discount_price, p.stock_quantity, p.product_status,
               p.average_rating, p.total_reviews, p.created_at,
               c.category_name, c.category_id,
               v.shop_name,
               (SELECT image_url FROM product_images WHERE product_id = p.product_id AND is_primary = TRUE LIMIT 1) as primary_image
        FROM products p
        LEFT JOIN categories c ON p.category_id = c.category_id
        LEFT JOIN vendors v ON p.vendor_id = v.vendor_id
        WHERE p.product_status = ?
      `;
      
      const params = [status];

      // Apply filters
      if (category) {
        query += ' AND p.category_id = ?';
        params.push(category);
      }

      if (minPrice) {
        query += ' AND p.base_price >= ?';
        params.push(parseFloat(minPrice));
      }

      if (maxPrice) {
        query += ' AND p.base_price <= ?';
        params.push(parseFloat(maxPrice));
      }

      if (search) {
        query += ' AND (p.product_name LIKE ? OR p.description LIKE ?)';
        params.push(`%${search}%`, `%${search}%`);
      }

      // Sorting
      const allowedSortFields = ['created_at', 'base_price', 'product_name', 'average_rating'];
      const sortField = allowedSortFields.includes(sortBy) ? sortBy : 'created_at';
      const order = sortOrder.toUpperCase() === 'ASC' ? 'ASC' : 'DESC';
      
      query += ` ORDER BY p.${sortField} ${order} LIMIT ? OFFSET ?`;
      params.push(parseInt(limit), parseInt(offset));

      const [products] = await db.query(query, params);

      // Get total count for pagination
      let countQuery = 'SELECT COUNT(*) as total FROM products p WHERE p.product_status = ?';
      const countParams = [status];

      if (category) {
        countQuery += ' AND p.category_id = ?';
        countParams.push(category);
      }

      if (minPrice) {
        countQuery += ' AND p.base_price >= ?';
        countParams.push(parseFloat(minPrice));
      }

      if (maxPrice) {
        countQuery += ' AND p.base_price <= ?';
        countParams.push(parseFloat(maxPrice));
      }

      if (search) {
        countQuery += ' AND (p.product_name LIKE ? OR p.description LIKE ?)';
        countParams.push(`%${search}%`, `%${search}%`);
      }

      const [countResult] = await db.query(countQuery, countParams);
      const total = countResult[0].total;

      res.status(200).json({
        success: true,
        data: {
          products,
          pagination: {
            page: parseInt(page),
            limit: parseInt(limit),
            total,
            totalPages: Math.ceil(total / limit)
          }
        }
      });
    } catch (error) {
      console.error('Get all products error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to retrieve products',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  // Get single product by ID or slug
  async getProduct(req, res) {
    try {
      const { identifier } = req.params;
      const isNumeric = /^\d+$/.test(identifier);

      const query = `
        SELECT p.product_id, p.vendor_id, p.product_name, p.slug, p.description,
               p.base_price, p.discount_price, p.stock_quantity, p.sku,
               p.product_status, p.weight, p.dimensions, p.average_rating,
               p.total_reviews, p.created_at, p.updated_at,
               c.category_id, c.category_name,
               v.vendor_id, v.shop_name, v.shop_description
        FROM products p
        LEFT JOIN categories c ON p.category_id = c.category_id
        LEFT JOIN vendors v ON p.vendor_id = v.vendor_id
        WHERE ${isNumeric ? 'p.product_id = ?' : 'p.slug = ?'}
      `;

      const [products] = await db.query(query, [identifier]);

      if (products.length === 0) {
        return res.status(404).json({
          success: false,
          message: 'Product not found'
        });
      }

      const product = products[0];

      // Get product images
      const [images] = await db.query(
        `SELECT image_id, image_url, is_primary, display_order
         FROM product_images
         WHERE product_id = ?
         ORDER BY is_primary DESC, display_order ASC`,
        [product.product_id]
      );

      // Get product variants
      const [variants] = await db.query(
        `SELECT variant_id, variant_name, variant_value, price_adjustment, stock_quantity
         FROM product_variants
         WHERE product_id = ?`,
        [product.product_id]
      );

      // Get recent reviews (limit 5)
      const [reviews] = await db.query(
        `SELECT r.review_id, r.rating, r.review_text, r.created_at,
                u.first_name, u.last_name, u.profile_picture
         FROM reviews r
         JOIN users u ON r.user_id = u.user_id
         WHERE r.product_id = ?
         ORDER BY r.created_at DESC
         LIMIT 5`,
        [product.product_id]
      );

      res.status(200).json({
        success: true,
        data: {
          ...product,
          images,
          variants,
          recentReviews: reviews
        }
      });
    } catch (error) {
      console.error('Get product error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to retrieve product',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  // Get product reviews
  async getProductReviews(req, res) {
    try {
      const { productId } = req.params;
      const { page = 1, limit = 10, rating } = req.query;
      const offset = (page - 1) * limit;

      let query = `
        SELECT r.review_id, r.rating, r.review_text, r.created_at,
               u.user_id, u.first_name, u.last_name, u.profile_picture
        FROM reviews r
        JOIN users u ON r.user_id = u.user_id
        WHERE r.product_id = ?
      `;
      
      const params = [productId];

      if (rating) {
        query += ' AND r.rating = ?';
        params.push(parseInt(rating));
      }

      query += ' ORDER BY r.created_at DESC LIMIT ? OFFSET ?';
      params.push(parseInt(limit), parseInt(offset));

      const [reviews] = await db.query(query, params);

      // Get total count and rating distribution
      const [stats] = await db.query(
        `SELECT 
          COUNT(*) as total_reviews,
          AVG(rating) as average_rating,
          SUM(CASE WHEN rating = 5 THEN 1 ELSE 0 END) as five_star,
          SUM(CASE WHEN rating = 4 THEN 1 ELSE 0 END) as four_star,
          SUM(CASE WHEN rating = 3 THEN 1 ELSE 0 END) as three_star,
          SUM(CASE WHEN rating = 2 THEN 1 ELSE 0 END) as two_star,
          SUM(CASE WHEN rating = 1 THEN 1 ELSE 0 END) as one_star
         FROM reviews
         WHERE product_id = ?`,
        [productId]
      );

      res.status(200).json({
        success: true,
        data: {
          reviews,
          statistics: stats[0],
          pagination: {
            page: parseInt(page),
            limit: parseInt(limit),
            total: stats[0].total_reviews,
            totalPages: Math.ceil(stats[0].total_reviews / limit)
          }
        }
      });
    } catch (error) {
      console.error('Get product reviews error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to retrieve reviews',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  // Add product review (authenticated users only)
  async addReview(req, res) {
    try {
      const userId = req.user.userId;
      const { productId } = req.params;
      const errors = validationResult(req);
      
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          errors: errors.array()
        });
      }

      const { rating, reviewText } = req.body;

      // Check if product exists
      const [products] = await db.query(
        'SELECT product_id FROM products WHERE product_id = ?',
        [productId]
      );

      if (products.length === 0) {
        return res.status(404).json({
          success: false,
          message: 'Product not found'
        });
      }

      // Check if user has purchased this product
      const [purchases] = await db.query(
        `SELECT COUNT(*) as purchase_count
         FROM orders o
         JOIN order_items oi ON o.order_id = oi.order_id
         WHERE o.user_id = ? AND oi.product_id = ? AND o.order_status = 'delivered'`,
        [userId, productId]
      );

      if (purchases[0].purchase_count === 0) {
        return res.status(403).json({
          success: false,
          message: 'You can only review products you have purchased'
        });
      }

      // Check if user already reviewed this product
      const [existingReviews] = await db.query(
        'SELECT review_id FROM reviews WHERE user_id = ? AND product_id = ?',
        [userId, productId]
      );

      if (existingReviews.length > 0) {
        return res.status(409).json({
          success: false,
          message: 'You have already reviewed this product'
        });
      }

      // Insert review
      const [result] = await db.query(
        `INSERT INTO reviews (user_id, product_id, rating, review_text, created_at)
         VALUES (?, ?, ?, ?, NOW())`,
        [userId, productId, rating, reviewText]
      );

      // Update product average rating and total reviews
      await db.query(
        `UPDATE products p
         SET average_rating = (SELECT AVG(rating) FROM reviews WHERE product_id = p.product_id),
             total_reviews = (SELECT COUNT(*) FROM reviews WHERE product_id = p.product_id)
         WHERE product_id = ?`,
        [productId]
      );

      res.status(201).json({
        success: true,
        message: 'Review added successfully',
        data: {
          reviewId: result.insertId
        }
      });
    } catch (error) {
      console.error('Add review error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to add review',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  // Get categories
  async getCategories(req, res) {
    try {
      const [categories] = await db.query(
        `SELECT c.category_id, c.category_name, c.slug, c.parent_category_id,
                COUNT(p.product_id) as product_count
         FROM categories c
         LEFT JOIN products p ON c.category_id = p.category_id AND p.product_status = 'active'
         GROUP BY c.category_id
         ORDER BY c.category_name ASC`
      );

      res.status(200).json({
        success: true,
        data: categories
      });
    } catch (error) {
      console.error('Get categories error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to retrieve categories',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  // Search products (advanced)
  async searchProducts(req, res) {
    try {
      const { q, page = 1, limit = 20 } = req.query;
      const offset = (page - 1) * limit;

      if (!q || q.trim().length === 0) {
        return res.status(400).json({
          success: false,
          message: 'Search query is required'
        });
      }

      const searchTerm = `%${q}%`;

      const [products] = await db.query(
        `SELECT p.product_id, p.product_name, p.slug, p.base_price, p.discount_price,
                p.average_rating, p.total_reviews, c.category_name, v.shop_name,
                (SELECT image_url FROM product_images WHERE product_id = p.product_id AND is_primary = TRUE LIMIT 1) as primary_image
         FROM products p
         LEFT JOIN categories c ON p.category_id = c.category_id
         LEFT JOIN vendors v ON p.vendor_id = v.vendor_id
         WHERE p.product_status = 'active'
         AND (p.product_name LIKE ? OR p.description LIKE ? OR p.sku LIKE ?)
         ORDER BY p.product_name ASC
         LIMIT ? OFFSET ?`,
        [searchTerm, searchTerm, searchTerm, parseInt(limit), parseInt(offset)]
      );

      const [countResult] = await db.query(
        `SELECT COUNT(*) as total
         FROM products
         WHERE product_status = 'active'
         AND (product_name LIKE ? OR description LIKE ? OR sku LIKE ?)`,
        [searchTerm, searchTerm, searchTerm]
      );

      res.status(200).json({
        success: true,
        data: {
          products,
          searchQuery: q,
          pagination: {
            page: parseInt(page),
            limit: parseInt(limit),
            total: countResult[0].total,
            totalPages: Math.ceil(countResult[0].total / limit)
          }
        }
      });
    } catch (error) {
      console.error('Search products error:', error);
      res.status(500).json({
        success: false,
        message: 'Search failed',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }
}

module.exports = new ProductController();