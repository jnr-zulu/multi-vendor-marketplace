const db = require('../config/database');
const { validationResult } = require('express-validator');
const bcrypt = require('bcryptjs');

class AdminController {
  // Get admin dashboard statistics
  async getDashboardStats(req, res) {
    try {
      const [stats] = await db.query(`
        SELECT 
          (SELECT COUNT(*) FROM users) as total_users,
          (SELECT COUNT(*) FROM users WHERE role = 'customer') as total_customers,
          (SELECT COUNT(*) FROM vendors) as total_vendors,
          (SELECT COUNT(*) FROM vendors WHERE vendor_status = 'active') as active_vendors,
          (SELECT COUNT(*) FROM products) as total_products,
          (SELECT COUNT(*) FROM products WHERE product_status = 'active') as active_products,
          (SELECT COUNT(*) FROM orders) as total_orders,
          (SELECT COUNT(*) FROM orders WHERE order_status = 'pending') as pending_orders,
          (SELECT COALESCE(SUM(total_amount), 0) FROM orders WHERE order_status = 'delivered') as total_revenue,
          (SELECT COALESCE(SUM(total_amount), 0) FROM orders 
           WHERE order_status = 'delivered' 
           AND DATE(created_at) = CURDATE()) as today_revenue
      `);

      // Get recent orders
      const [recentOrders] = await db.query(`
        SELECT o.order_id, o.order_number, o.order_status, o.total_amount, o.created_at,
               u.first_name, u.last_name, u.email
        FROM orders o
        JOIN users u ON o.user_id = u.user_id
        ORDER BY o.created_at DESC
        LIMIT 10
      `);

      // Get top selling products
      const [topProducts] = await db.query(`
        SELECT p.product_id, p.product_name, p.base_price,
               COUNT(oi.order_item_id) as order_count,
               SUM(oi.quantity) as total_sold,
               SUM(oi.subtotal) as total_revenue
        FROM products p
        JOIN order_items oi ON p.product_id = oi.product_id
        GROUP BY p.product_id
        ORDER BY total_sold DESC
        LIMIT 10
      `);

      // Get monthly revenue trend (last 12 months)
      const [revenueTrend] = await db.query(`
        SELECT 
          DATE_FORMAT(created_at, '%Y-%m') as month,
          COALESCE(SUM(total_amount), 0) as revenue,
          COUNT(*) as order_count
        FROM orders
        WHERE order_status = 'delivered'
        AND created_at >= DATE_SUB(NOW(), INTERVAL 12 MONTH)
        GROUP BY month
        ORDER BY month ASC
      `);

      res.status(200).json({
        success: true,
        data: {
          statistics: stats[0],
          recentOrders,
          topProducts,
          revenueTrend
        }
      });
    } catch (error) {
      console.error('Get dashboard stats error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to retrieve dashboard statistics',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  // Get all users
  async getUsers(req, res) {
    try {
      const { page = 1, limit = 20, role, status, search } = req.query;
      const offset = (page - 1) * limit;

      let query = `
        SELECT user_id, email, first_name, last_name, role, account_status,
               phone_number, created_at, last_login
        FROM users
        WHERE 1=1
      `;
      
      const params = [];

      if (role) {
        query += ' AND role = ?';
        params.push(role);
      }

      if (status) {
        query += ' AND account_status = ?';
        params.push(status);
      }

      if (search) {
        query += ' AND (email LIKE ? OR first_name LIKE ? OR last_name LIKE ?)';
        const searchTerm = `%${search}%`;
        params.push(searchTerm, searchTerm, searchTerm);
      }

      query += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
      params.push(parseInt(limit), parseInt(offset));

      const [users] = await db.query(query, params);

      // Get total count
      let countQuery = 'SELECT COUNT(*) as total FROM users WHERE 1=1';
      const countParams = [];
      
      if (role) {
        countQuery += ' AND role = ?';
        countParams.push(role);
      }
      
      if (status) {
        countQuery += ' AND account_status = ?';
        countParams.push(status);
      }
      
      if (search) {
        countQuery += ' AND (email LIKE ? OR first_name LIKE ? OR last_name LIKE ?)';
        const searchTerm = `%${search}%`;
        countParams.push(searchTerm, searchTerm, searchTerm);
      }

      const [countResult] = await db.query(countQuery, countParams);

      res.status(200).json({
        success: true,
        data: {
          users,
          pagination: {
            page: parseInt(page),
            limit: parseInt(limit),
            total: countResult[0].total,
            totalPages: Math.ceil(countResult[0].total / limit)
          }
        }
      });
    } catch (error) {
      console.error('Get users error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to retrieve users',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  // Update user status
  async updateUserStatus(req, res) {
    try {
      const { userId } = req.params;
      const { accountStatus } = req.body;

      const validStatuses = ['active', 'suspended', 'banned'];
      
      if (!validStatuses.includes(accountStatus)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid account status'
        });
      }

      const [users] = await db.query(
        'SELECT user_id FROM users WHERE user_id = ?',
        [userId]
      );

      if (users.length === 0) {
        return res.status(404).json({
          success: false,
          message: 'User not found'
        });
      }

      await db.query(
        'UPDATE users SET account_status = ?, updated_at = NOW() WHERE user_id = ?',
        [accountStatus, userId]
      );

      res.status(200).json({
        success: true,
        message: 'User status updated successfully'
      });
    } catch (error) {
      console.error('Update user status error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to update user status',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  // Get all vendors
  async getVendors(req, res) {
    try {
      const { page = 1, limit = 20, status, search } = req.query;
      const offset = (page - 1) * limit;

      let query = `
        SELECT v.vendor_id, v.shop_name, v.shop_description, v.business_type,
               v.vendor_status, v.average_rating, v.total_reviews, v.created_at,
               u.email, u.first_name, u.last_name,
               (SELECT COUNT(*) FROM products WHERE vendor_id = v.vendor_id) as product_count,
               (SELECT COUNT(*) FROM order_items WHERE vendor_id = v.vendor_id) as order_count
        FROM vendors v
        JOIN users u ON v.user_id = u.user_id
        WHERE 1=1
      `;
      
      const params = [];

      if (status) {
        query += ' AND v.vendor_status = ?';
        params.push(status);
      }

      if (search) {
        query += ' AND (v.shop_name LIKE ? OR u.email LIKE ?)';
        const searchTerm = `%${search}%`;
        params.push(searchTerm, searchTerm);
      }

      query += ' ORDER BY v.created_at DESC LIMIT ? OFFSET ?';
      params.push(parseInt(limit), parseInt(offset));

      const [vendors] = await db.query(query, params);

      // Get total count
      let countQuery = 'SELECT COUNT(*) as total FROM vendors v JOIN users u ON v.user_id = u.user_id WHERE 1=1';
      const countParams = [];
      
      if (status) {
        countQuery += ' AND v.vendor_status = ?';
        countParams.push(status);
      }
      
      if (search) {
        countQuery += ' AND (v.shop_name LIKE ? OR u.email LIKE ?)';
        const searchTerm = `%${search}%`;
        countParams.push(searchTerm, searchTerm);
      }

      const [countResult] = await db.query(countQuery, countParams);

      res.status(200).json({
        success: true,
        data: {
          vendors,
          pagination: {
            page: parseInt(page),
            limit: parseInt(limit),
            total: countResult[0].total,
            totalPages: Math.ceil(countResult[0].total / limit)
          }
        }
      });
    } catch (error) {
      console.error('Get vendors error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to retrieve vendors',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  // Approve/reject vendor
  async updateVendorStatus(req, res) {
    try {
      const { vendorId } = req.params;
      const { vendorStatus, rejectionReason } = req.body;

      const validStatuses = ['active', 'suspended', 'rejected'];
      
      if (!validStatuses.includes(vendorStatus)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid vendor status'
        });
      }

      const [vendors] = await db.query(
        'SELECT vendor_id, user_id FROM vendors WHERE vendor_id = ?',
        [vendorId]
      );

      if (vendors.length === 0) {
        return res.status(404).json({
          success: false,
          message: 'Vendor not found'
        });
      }

      await db.query(
        'UPDATE vendors SET vendor_status = ?, updated_at = NOW() WHERE vendor_id = ?',
        [vendorStatus, vendorId]
      );

      // If approved, ensure user role is vendor
      if (vendorStatus === 'active') {
        await db.query(
          'UPDATE users SET role = ? WHERE user_id = ?',
          ['vendor', vendors[0].user_id]
        );
      }

      res.status(200).json({
        success: true,
        message: `Vendor ${vendorStatus} successfully`
      });
    } catch (error) {
      console.error('Update vendor status error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to update vendor status',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  // Get all products
  async getAllProducts(req, res) {
    try {
      const { page = 1, limit = 20, status, vendorId, search } = req.query;
      const offset = (page - 1) * limit;

      let query = `
        SELECT p.product_id, p.product_name, p.slug, p.base_price, p.discount_price,
               p.stock_quantity, p.product_status, p.created_at,
               v.shop_name, v.vendor_id, c.category_name,
               (SELECT image_url FROM product_images WHERE product_id = p.product_id AND is_primary = TRUE LIMIT 1) as primary_image
        FROM products p
        LEFT JOIN vendors v ON p.vendor_id = v.vendor_id
        LEFT JOIN categories c ON p.category_id = c.category_id
        WHERE 1=1
      `;
      
      const params = [];

      if (status) {
        query += ' AND p.product_status = ?';
        params.push(status);
      }

      if (vendorId) {
        query += ' AND p.vendor_id = ?';
        params.push(vendorId);
      }

      if (search) {
        query += ' AND (p.product_name LIKE ? OR p.sku LIKE ?)';
        const searchTerm = `%${search}%`;
        params.push(searchTerm, searchTerm);
      }

      query += ' ORDER BY p.created_at DESC LIMIT ? OFFSET ?';
      params.push(parseInt(limit), parseInt(offset));

      const [products] = await db.query(query, params);

      // Get total count
      let countQuery = 'SELECT COUNT(*) as total FROM products WHERE 1=1';
      const countParams = [];
      
      if (status) {
        countQuery += ' AND product_status = ?';
        countParams.push(status);
      }
      
      if (vendorId) {
        countQuery += ' AND vendor_id = ?';
        countParams.push(vendorId);
      }
      
      if (search) {
        countQuery += ' AND (product_name LIKE ? OR sku LIKE ?)';
        const searchTerm = `%${search}%`;
        countParams.push(searchTerm, searchTerm);
      }

      const [countResult] = await db.query(countQuery, countParams);

      res.status(200).json({
        success: true,
        data: {
          products,
          pagination: {
            page: parseInt(page),
            limit: parseInt(limit),
            total: countResult[0].total,
            totalPages: Math.ceil(countResult[0].total / limit)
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

  // Update product status
  async updateProductStatus(req, res) {
    try {
      const { productId } = req.params;
      const { productStatus } = req.body;

      const validStatuses = ['active', 'inactive', 'out_of_stock'];
      
      if (!validStatuses.includes(productStatus)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid product status'
        });
      }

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

      await db.query(
        'UPDATE products SET product_status = ?, updated_at = NOW() WHERE product_id = ?',
        [productStatus, productId]
      );

      res.status(200).json({
        success: true,
        message: 'Product status updated successfully'
      });
    } catch (error) {
      console.error('Update product status error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to update product status',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  // Get all orders
  async getAllOrders(req, res) {
    try {
      const { page = 1, limit = 20, status, search } = req.query;
      const offset = (page - 1) * limit;

      let query = `
        SELECT o.order_id, o.order_number, o.order_status, o.payment_status,
               o.total_amount, o.created_at,
               u.first_name, u.last_name, u.email,
               COUNT(DISTINCT oi.order_item_id) as item_count
        FROM orders o
        JOIN users u ON o.user_id = u.user_id
        LEFT JOIN order_items oi ON o.order_id = oi.order_id
        WHERE 1=1
      `;
      
      const params = [];

      if (status) {
        query += ' AND o.order_status = ?';
        params.push(status);
      }

      if (search) {
        query += ' AND (o.order_number LIKE ? OR u.email LIKE ?)';
        const searchTerm = `%${search}%`;
        params.push(searchTerm, searchTerm);
      }

      query += ' GROUP BY o.order_id ORDER BY o.created_at DESC LIMIT ? OFFSET ?';
      params.push(parseInt(limit), parseInt(offset));

      const [orders] = await db.query(query, params);

      // Get total count
      let countQuery = 'SELECT COUNT(*) as total FROM orders o JOIN users u ON o.user_id = u.user_id WHERE 1=1';
      const countParams = [];
      
      if (status) {
        countQuery += ' AND o.order_status = ?';
        countParams.push(status);
      }
      
      if (search) {
        countQuery += ' AND (o.order_number LIKE ? OR u.email LIKE ?)';
        const searchTerm = `%${search}%`;
        countParams.push(searchTerm, searchTerm);
      }

      const [countResult] = await db.query(countQuery, countParams);

      res.status(200).json({
        success: true,
        data: {
          orders,
          pagination: {
            page: parseInt(page),
            limit: parseInt(limit),
            total: countResult[0].total,
            totalPages: Math.ceil(countResult[0].total / limit)
          }
        }
      });
    } catch (error) {
      console.error('Get all orders error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to retrieve orders',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  // Update order status
  async updateOrderStatus(req, res) {
    try {
      const { orderId } = req.params;
      const { orderStatus, notes } = req.body;

      const validStatuses = ['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled'];
      
      if (!validStatuses.includes(orderStatus)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid order status'
        });
      }

      const [orders] = await db.query(
        'SELECT order_id FROM orders WHERE order_id = ?',
        [orderId]
      );

      if (orders.length === 0) {
        return res.status(404).json({
          success: false,
          message: 'Order not found'
        });
      }

      await db.query(
        'UPDATE orders SET order_status = ?, updated_at = NOW() WHERE order_id = ?',
        [orderStatus, orderId]
      );

      // Add tracking entry
      await db.query(
        `INSERT INTO order_tracking (order_id, status, status_date, notes)
         VALUES (?, ?, NOW(), ?)`,
        [orderId, orderStatus, notes || `Order status updated to ${orderStatus}`]
      );

      res.status(200).json({
        success: true,
        message: 'Order status updated successfully'
      });
    } catch (error) {
      console.error('Update order status error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to update order status',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  // Manage categories
  async getCategories(req, res) {
    try {
      const [categories] = await db.query(`
        SELECT c.category_id, c.category_name, c.slug, c.parent_category_id,
               pc.category_name as parent_category_name,
               COUNT(p.product_id) as product_count
        FROM categories c
        LEFT JOIN categories pc ON c.parent_category_id = pc.category_id
        LEFT JOIN products p ON c.category_id = p.category_id
        GROUP BY c.category_id
        ORDER BY c.category_name ASC
      `);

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

  async addCategory(req, res) {
    try {
      const errors = validationResult(req);
      
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          errors: errors.array()
        });
      }

      const { categoryName, parentCategoryId } = req.body;

      // Generate slug
      const slug = categoryName.toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');

      const [result] = await db.query(
        'INSERT INTO categories (category_name, slug, parent_category_id) VALUES (?, ?, ?)',
        [categoryName, slug, parentCategoryId || null]
      );

      res.status(201).json({
        success: true,
        message: 'Category created successfully',
        data: {
          categoryId: result.insertId
        }
      });
    } catch (error) {
      console.error('Add category error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to create category',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  async updateCategory(req, res) {
    try {
      const { categoryId } = req.params;
      const { categoryName, parentCategoryId } = req.body;

      const [categories] = await db.query(
        'SELECT category_id FROM categories WHERE category_id = ?',
        [categoryId]
      );

      if (categories.length === 0) {
        return res.status(404).json({
          success: false,
          message: 'Category not found'
        });
      }

      const updateFields = [];
      const updateValues = [];

      if (categoryName) {
        updateFields.push('category_name = ?');
        updateValues.push(categoryName);
        
        const slug = categoryName.toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-|-$/g, '');
        updateFields.push('slug = ?');
        updateValues.push(slug);
      }

      if (parentCategoryId !== undefined) {
        updateFields.push('parent_category_id = ?');
        updateValues.push(parentCategoryId || null);
      }

      if (updateFields.length > 0) {
        updateValues.push(categoryId);
        await db.query(
          `UPDATE categories SET ${updateFields.join(', ')} WHERE category_id = ?`,
          updateValues
        );
      }

      res.status(200).json({
        success: true,
        message: 'Category updated successfully'
      });
    } catch (error) {
      console.error('Update category error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to update category',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  async deleteCategory(req, res) {
    try {
      const { categoryId } = req.params;

      // Check if category has products
      const [products] = await db.query(
        'SELECT COUNT(*) as count FROM products WHERE category_id = ?',
        [categoryId]
      );

      if (products[0].count > 0) {
        return res.status(400).json({
          success: false,
          message: 'Cannot delete category with existing products'
        });
      }

      // Check if category has subcategories
      const [subcategories] = await db.query(
        'SELECT COUNT(*) as count FROM categories WHERE parent_category_id = ?',
        [categoryId]
      );

      if (subcategories[0].count > 0) {
        return res.status(400).json({
          success: false,
          message: 'Cannot delete category with subcategories'
        });
      }

      await db.query('DELETE FROM categories WHERE category_id = ?', [categoryId]);

      res.status(200).json({
        success: true,
        message: 'Category deleted successfully'
      });
    } catch (error) {
      console.error('Delete category error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to delete category',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }
}

module.exports = new AdminController();