const db = require('../config/database');
const { validationResult } = require('express-validator');
const bcrypt = require('bcryptjs');

class VendorController {
  // Register as vendor
  async registerVendor(req, res) {
    const connection = await db.getConnection();
    
    try {
      const userId = req.user.userId;
      const errors = validationResult(req);
      
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          errors: errors.array()
        });
      }

      const {
        shopName,
        shopDescription,
        businessType,
        taxId,
        businessAddress,
        businessPhone,
        businessEmail
      } = req.body;

      await connection.beginTransaction();

      // Check if user is already a vendor
      const [existingVendors] = await connection.query(
        'SELECT vendor_id FROM vendors WHERE user_id = ?',
        [userId]
      );

      if (existingVendors.length > 0) {
        await connection.rollback();
        return res.status(409).json({
          success: false,
          message: 'User is already registered as a vendor'
        });
      }

      // Check if shop name is unique
      const [existingShops] = await connection.query(
        'SELECT vendor_id FROM vendors WHERE shop_name = ?',
        [shopName]
      );

      if (existingShops.length > 0) {
        await connection.rollback();
        return res.status(409).json({
          success: false,
          message: 'Shop name already exists'
        });
      }

      // Create vendor profile
      const [result] = await connection.query(
        `INSERT INTO vendors (
          user_id, shop_name, shop_description, business_type, tax_id,
          business_address, business_phone, business_email, vendor_status,
          created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pending', NOW())`,
        [
          userId,
          shopName,
          shopDescription,
          businessType,
          taxId,
          businessAddress,
          businessPhone,
          businessEmail
        ]
      );

      // Update user role to vendor
      await connection.query(
        'UPDATE users SET role = ? WHERE user_id = ?',
        ['vendor', userId]
      );

      await connection.commit();

      res.status(201).json({
        success: true,
        message: 'Vendor registration submitted. Awaiting approval.',
        data: {
          vendorId: result.insertId
        }
      });
    } catch (error) {
      await connection.rollback();
      console.error('Register vendor error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to register vendor',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    } finally {
      connection.release();
    }
  }

  // Get vendor dashboard
  async getVendorDashboard(req, res) {
    try {
      const userId = req.user.userId;

      // Get vendor info
      const [vendors] = await db.query(
        'SELECT * FROM vendors WHERE user_id = ?',
        [userId]
      );

      if (vendors.length === 0) {
        return res.status(404).json({
          success: false,
          message: 'Vendor profile not found'
        });
      }

      const vendor = vendors[0];
      const vendorId = vendor.vendor_id;

      // Get statistics
      const [stats] = await db.query(
        `SELECT 
          (SELECT COUNT(*) FROM products WHERE vendor_id = ?) as total_products,
          (SELECT COUNT(*) FROM products WHERE vendor_id = ? AND product_status = 'active') as active_products,
          (SELECT COUNT(*) FROM order_items WHERE vendor_id = ?) as total_orders,
          (SELECT COALESCE(SUM(subtotal), 0) FROM order_items WHERE vendor_id = ?) as total_revenue,
          (SELECT COUNT(*) FROM order_items oi 
           JOIN orders o ON oi.order_id = o.order_id 
           WHERE oi.vendor_id = ? AND o.order_status = 'pending') as pending_orders`,
        [vendorId, vendorId, vendorId, vendorId, vendorId]
      );

      // Get recent orders
      const [recentOrders] = await db.query(
        `SELECT o.order_id, o.order_number, o.created_at, o.order_status,
                oi.quantity, oi.subtotal, p.product_name,
                u.first_name, u.last_name
         FROM order_items oi
         JOIN orders o ON oi.order_id = o.order_id
         JOIN products p ON oi.product_id = p.product_id
         JOIN users u ON o.user_id = u.user_id
         WHERE oi.vendor_id = ?
         ORDER BY o.created_at DESC
         LIMIT 10`,
        [vendorId]
      );

      // Get low stock products
      const [lowStock] = await db.query(
        `SELECT product_id, product_name, stock_quantity
         FROM products
         WHERE vendor_id = ? AND stock_quantity < 10 AND product_status = 'active'
         ORDER BY stock_quantity ASC
         LIMIT 10`,
        [vendorId]
      );

      res.status(200).json({
        success: true,
        data: {
          vendor,
          statistics: stats[0],
          recentOrders,
          lowStock
        }
      });
    } catch (error) {
      console.error('Get vendor dashboard error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to retrieve dashboard',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  // Add product
  async addProduct(req, res) {
    const connection = await db.getConnection();
    
    try {
      const userId = req.user.userId;
      const errors = validationResult(req);
      
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          errors: errors.array()
        });
      }

      const {
        productName,
        categoryId,
        description,
        basePrice,
        discountPrice,
        stockQuantity,
        sku,
        weight,
        dimensions,
        images, // array of { imageUrl, isPrimary, displayOrder }
        variants // array of { variantName, variantValue, priceAdjustment, stockQuantity }
      } = req.body;

      await connection.beginTransaction();

      // Get vendor ID
      const [vendors] = await connection.query(
        'SELECT vendor_id, vendor_status FROM vendors WHERE user_id = ?',
        [userId]
      );

      if (vendors.length === 0) {
        await connection.rollback();
        return res.status(404).json({
          success: false,
          message: 'Vendor profile not found'
        });
      }

      if (vendors[0].vendor_status !== 'active') {
        await connection.rollback();
        return res.status(403).json({
          success: false,
          message: 'Vendor account is not active'
        });
      }

      const vendorId = vendors[0].vendor_id;

      // Generate slug
      const slug = productName.toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');

      // Insert product
      const [productResult] = await connection.query(
        `INSERT INTO products (
          vendor_id, category_id, product_name, slug, description,
          base_price, discount_price, stock_quantity, sku, weight, dimensions,
          product_status, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'active', NOW())`,
        [
          vendorId,
          categoryId,
          productName,
          slug,
          description,
          basePrice,
          discountPrice || null,
          stockQuantity,
          sku,
          weight || null,
          dimensions || null
        ]
      );

      const productId = productResult.insertId;

      // Insert images
      if (images && images.length > 0) {
        for (const image of images) {
          await connection.query(
            `INSERT INTO product_images (product_id, image_url, is_primary, display_order)
             VALUES (?, ?, ?, ?)`,
            [productId, image.imageUrl, image.isPrimary || false, image.displayOrder || 0]
          );
        }
      }

      // Insert variants
      if (variants && variants.length > 0) {
        for (const variant of variants) {
          await connection.query(
            `INSERT INTO product_variants (
              product_id, variant_name, variant_value, price_adjustment, stock_quantity
            ) VALUES (?, ?, ?, ?, ?)`,
            [
              productId,
              variant.variantName,
              variant.variantValue,
              variant.priceAdjustment || 0,
              variant.stockQuantity
            ]
          );
        }
      }

      await connection.commit();

      res.status(201).json({
        success: true,
        message: 'Product added successfully',
        data: {
          productId
        }
      });
    } catch (error) {
      await connection.rollback();
      console.error('Add product error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to add product',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    } finally {
      connection.release();
    }
  }

  // Update product
  async updateProduct(req, res) {
    const connection = await db.getConnection();
    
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

      await connection.beginTransaction();

      // Verify product belongs to vendor
      const [products] = await connection.query(
        `SELECT p.product_id 
         FROM products p
         JOIN vendors v ON p.vendor_id = v.vendor_id
         WHERE p.product_id = ? AND v.user_id = ?`,
        [productId, userId]
      );

      if (products.length === 0) {
        await connection.rollback();
        return res.status(404).json({
          success: false,
          message: 'Product not found or access denied'
        });
      }

      const updateFields = [];
      const updateValues = [];

      const allowedFields = [
        'product_name', 'category_id', 'description', 'base_price',
        'discount_price', 'stock_quantity', 'sku', 'weight', 'dimensions',
        'product_status'
      ];

      for (const field of allowedFields) {
        if (req.body[field] !== undefined) {
          updateFields.push(`${field} = ?`);
          updateValues.push(req.body[field]);
        }
      }

      if (updateFields.length > 0) {
        updateFields.push('updated_at = NOW()');
        updateValues.push(productId);

        await connection.query(
          `UPDATE products SET ${updateFields.join(', ')} WHERE product_id = ?`,
          updateValues
        );
      }

      await connection.commit();

      res.status(200).json({
        success: true,
        message: 'Product updated successfully'
      });
    } catch (error) {
      await connection.rollback();
      console.error('Update product error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to update product',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    } finally {
      connection.release();
    }
  }

  // Delete product
  async deleteProduct(req, res) {
    try {
      const userId = req.user.userId;
      const { productId } = req.params;

      // Verify product belongs to vendor
      const [products] = await db.query(
        `SELECT p.product_id 
         FROM products p
         JOIN vendors v ON p.vendor_id = v.vendor_id
         WHERE p.product_id = ? AND v.user_id = ?`,
        [productId, userId]
      );

      if (products.length === 0) {
        return res.status(404).json({
          success: false,
          message: 'Product not found or access denied'
        });
      }

      // Soft delete by setting status to inactive
      await db.query(
        'UPDATE products SET product_status = ?, updated_at = NOW() WHERE product_id = ?',
        ['inactive', productId]
      );

      res.status(200).json({
        success: true,
        message: 'Product deleted successfully'
      });
    } catch (error) {
      console.error('Delete product error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to delete product',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  // Get vendor products
  async getVendorProducts(req, res) {
    try {
      const userId = req.user.userId;
      const { page = 1, limit = 20, status, search } = req.query;
      const offset = (page - 1) * limit;

      // Get vendor ID
      const [vendors] = await db.query(
        'SELECT vendor_id FROM vendors WHERE user_id = ?',
        [userId]
      );

      if (vendors.length === 0) {
        return res.status(404).json({
          success: false,
          message: 'Vendor profile not found'
        });
      }

      const vendorId = vendors[0].vendor_id;

      let query = `
        SELECT p.product_id, p.product_name, p.slug, p.base_price, p.discount_price,
               p.stock_quantity, p.product_status, p.average_rating, p.total_reviews,
               p.created_at, c.category_name,
               (SELECT image_url FROM product_images WHERE product_id = p.product_id AND is_primary = TRUE LIMIT 1) as primary_image,
               (SELECT COUNT(*) FROM order_items WHERE product_id = p.product_id) as total_sales
        FROM products p
        LEFT JOIN categories c ON p.category_id = c.category_id
        WHERE p.vendor_id = ?
      `;
      
      const params = [vendorId];

      if (status) {
        query += ' AND p.product_status = ?';
        params.push(status);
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
      let countQuery = 'SELECT COUNT(*) as total FROM products WHERE vendor_id = ?';
      const countParams = [vendorId];
      
      if (status) {
        countQuery += ' AND product_status = ?';
        countParams.push(status);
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
      console.error('Get vendor products error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to retrieve products',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  // Get vendor orders
  async getVendorOrders(req, res) {
    try {
      const userId = req.user.userId;
      const { page = 1, limit = 20, status } = req.query;
      const offset = (page - 1) * limit;

      // Get vendor ID
      const [vendors] = await db.query(
        'SELECT vendor_id FROM vendors WHERE user_id = ?',
        [userId]
      );

      if (vendors.length === 0) {
        return res.status(404).json({
          success: false,
          message: 'Vendor profile not found'
        });
      }

      const vendorId = vendors[0].vendor_id;

      let query = `
        SELECT o.order_id, o.order_number, o.order_status, o.created_at,
               oi.order_item_id, oi.quantity, oi.unit_price, oi.subtotal,
               p.product_name, p.product_id,
               u.first_name, u.last_name, u.email
        FROM order_items oi
        JOIN orders o ON oi.order_id = o.order_id
        JOIN products p ON oi.product_id = p.product_id
        JOIN users u ON o.user_id = u.user_id
        WHERE oi.vendor_id = ?
      `;
      
      const params = [vendorId];

      if (status) {
        query += ' AND o.order_status = ?';
        params.push(status);
      }

      query += ' ORDER BY o.created_at DESC LIMIT ? OFFSET ?';
      params.push(parseInt(limit), parseInt(offset));

      const [orders] = await db.query(query, params);

      // Get total count
      let countQuery = `
        SELECT COUNT(DISTINCT o.order_id) as total
        FROM order_items oi
        JOIN orders o ON oi.order_id = o.order_id
        WHERE oi.vendor_id = ?
      `;
      const countParams = [vendorId];
      
      if (status) {
        countQuery += ' AND o.order_status = ?';
        countParams.push(status);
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
      console.error('Get vendor orders error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to retrieve orders',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  // Update vendor profile
  async updateVendorProfile(req, res) {
    try {
      const userId = req.user.userId;
      const errors = validationResult(req);
      
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          errors: errors.array()
        });
      }

      const updateFields = [];
      const updateValues = [];

      const allowedFields = [
        'shop_name', 'shop_description', 'business_type', 'business_address',
        'business_phone', 'business_email', 'shop_logo', 'shop_banner'
      ];

      for (const field of allowedFields) {
        if (req.body[field] !== undefined) {
          updateFields.push(`${field} = ?`);
          updateValues.push(req.body[field]);
        }
      }

      if (updateFields.length === 0) {
        return res.status(400).json({
          success: false,
          message: 'No fields to update'
        });
      }

      updateFields.push('updated_at = NOW()');
      updateValues.push(userId);

      await db.query(
        `UPDATE vendors SET ${updateFields.join(', ')} WHERE user_id = ?`,
        updateValues
      );

      res.status(200).json({
        success: true,
        message: 'Vendor profile updated successfully'
      });
    } catch (error) {
      console.error('Update vendor profile error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to update profile',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }
}

module.exports = new VendorController();