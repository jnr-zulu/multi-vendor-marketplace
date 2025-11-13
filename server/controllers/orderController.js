const db = require('../config/database');
const { validationResult } = require('express-validator');

class OrderController {
  // Create new order
  async createOrder(req, res) {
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
        shippingAddressId,
        billingAddressId,
        paymentMethod,
        items // array of { productId, variantId?, quantity }
      } = req.body;

      await connection.beginTransaction();

      // Validate addresses belong to user
      const [addresses] = await connection.query(
        'SELECT address_id FROM user_addresses WHERE user_id = ? AND address_id IN (?, ?)',
        [userId, shippingAddressId, billingAddressId]
      );

      if (addresses.length !== 2) {
        await connection.rollback();
        return res.status(400).json({
          success: false,
          message: 'Invalid shipping or billing address'
        });
      }

      // Calculate order totals and validate stock
      let subtotal = 0;
      const orderItems = [];

      for (const item of items) {
        const [products] = await connection.query(
          `SELECT p.product_id, p.product_name, p.vendor_id, p.base_price, 
                  p.discount_price, p.stock_quantity,
                  COALESCE(pv.price_adjustment, 0) as variant_adjustment,
                  COALESCE(pv.stock_quantity, p.stock_quantity) as available_stock
           FROM products p
           LEFT JOIN product_variants pv ON p.product_id = pv.product_id 
                                         AND pv.variant_id = ?
           WHERE p.product_id = ? AND p.product_status = 'active'`,
          [item.variantId || null, item.productId]
        );

        if (products.length === 0) {
          await connection.rollback();
          return res.status(404).json({
            success: false,
            message: `Product ${item.productId} not found or inactive`
          });
        }

        const product = products[0];
        
        if (product.available_stock < item.quantity) {
          await connection.rollback();
          return res.status(400).json({
            success: false,
            message: `Insufficient stock for product: ${product.product_name}`
          });
        }

        const price = (product.discount_price || product.base_price) + product.variant_adjustment;
        const itemTotal = price * item.quantity;
        subtotal += itemTotal;

        orderItems.push({
          productId: product.product_id,
          variantId: item.variantId || null,
          vendorId: product.vendor_id,
          quantity: item.quantity,
          price: price,
          subtotal: itemTotal
        });
      }

      // Calculate tax and shipping (simplified - should be more complex in production)
      const taxRate = 0.15; // 15% tax
      const taxAmount = subtotal * taxRate;
      const shippingCost = subtotal > 100 ? 0 : 10; // Free shipping over $100
      const totalAmount = subtotal + taxAmount + shippingCost;

      // Create order
      const [orderResult] = await connection.query(
        `INSERT INTO orders (
          user_id, order_number, order_status, payment_status, payment_method,
          subtotal, tax_amount, shipping_cost, total_amount,
          shipping_address_id, billing_address_id, created_at
        ) VALUES (?, ?, 'pending', 'pending', ?, ?, ?, ?, ?, ?, ?, NOW())`,
        [
          userId,
          `ORD-${Date.now()}-${Math.random().toString(36).substr(2, 9).toUpperCase()}`,
          paymentMethod,
          subtotal,
          taxAmount,
          shippingCost,
          totalAmount,
          shippingAddressId,
          billingAddressId
        ]
      );

      const orderId = orderResult.insertId;

      // Insert order items and update stock
      for (const item of orderItems) {
        await connection.query(
          `INSERT INTO order_items (
            order_id, product_id, variant_id, vendor_id, quantity, unit_price, subtotal
          ) VALUES (?, ?, ?, ?, ?, ?, ?)`,
          [
            orderId,
            item.productId,
            item.variantId,
            item.vendorId,
            item.quantity,
            item.price,
            item.subtotal
          ]
        );

        // Update stock
        if (item.variantId) {
          await connection.query(
            'UPDATE product_variants SET stock_quantity = stock_quantity - ? WHERE variant_id = ?',
            [item.quantity, item.variantId]
          );
        } else {
          await connection.query(
            'UPDATE products SET stock_quantity = stock_quantity - ? WHERE product_id = ?',
            [item.quantity, item.productId]
          );
        }
      }

      await connection.commit();

      res.status(201).json({
        success: true,
        message: 'Order created successfully',
        data: {
          orderId,
          totalAmount
        }
      });
    } catch (error) {
      await connection.rollback();
      console.error('Create order error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to create order',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    } finally {
      connection.release();
    }
  }

  // Get user orders
  async getUserOrders(req, res) {
    try {
      const userId = req.user.userId;
      const { page = 1, limit = 10, status } = req.query;
      const offset = (page - 1) * limit;

      let query = `
        SELECT o.order_id, o.order_number, o.order_status, o.payment_status,
               o.total_amount, o.created_at,
               COUNT(DISTINCT oi.order_item_id) as item_count
        FROM orders o
        LEFT JOIN order_items oi ON o.order_id = oi.order_id
        WHERE o.user_id = ?
      `;
      
      const params = [userId];

      if (status) {
        query += ' AND o.order_status = ?';
        params.push(status);
      }

      query += ' GROUP BY o.order_id ORDER BY o.created_at DESC LIMIT ? OFFSET ?';
      params.push(parseInt(limit), parseInt(offset));

      const [orders] = await db.query(query, params);

      const [countResult] = await db.query(
        `SELECT COUNT(*) as total FROM orders WHERE user_id = ?${status ? ' AND order_status = ?' : ''}`,
        status ? [userId, status] : [userId]
      );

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
      console.error('Get user orders error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to retrieve orders',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  // Get order details
  async getOrderDetails(req, res) {
    try {
      const userId = req.user.userId;
      const { orderId } = req.params;

      const [orders] = await db.query(
        `SELECT o.*, 
                sa.address_line1 as shipping_address_line1, sa.address_line2 as shipping_address_line2,
                sa.city as shipping_city, sa.state as shipping_state, sa.postal_code as shipping_postal_code,
                sa.country as shipping_country, sa.phone_number as shipping_phone,
                ba.address_line1 as billing_address_line1, ba.address_line2 as billing_address_line2,
                ba.city as billing_city, ba.state as billing_state, ba.postal_code as billing_postal_code,
                ba.country as billing_country
         FROM orders o
         LEFT JOIN user_addresses sa ON o.shipping_address_id = sa.address_id
         LEFT JOIN user_addresses ba ON o.billing_address_id = ba.address_id
         WHERE o.order_id = ? AND o.user_id = ?`,
        [orderId, userId]
      );

      if (orders.length === 0) {
        return res.status(404).json({
          success: false,
          message: 'Order not found'
        });
      }

      const order = orders[0];

      // Get order items
      const [items] = await db.query(
        `SELECT oi.*, p.product_name, p.slug,
                (SELECT image_url FROM product_images WHERE product_id = p.product_id AND is_primary = TRUE LIMIT 1) as product_image,
                pv.variant_name, pv.variant_value,
                v.shop_name, v.vendor_id
         FROM order_items oi
         JOIN products p ON oi.product_id = p.product_id
         LEFT JOIN product_variants pv ON oi.variant_id = pv.variant_id
         LEFT JOIN vendors v ON oi.vendor_id = v.vendor_id
         WHERE oi.order_id = ?`,
        [orderId]
      );

      // Get order tracking
      const [tracking] = await db.query(
        `SELECT status, status_date, notes
         FROM order_tracking
         WHERE order_id = ?
         ORDER BY status_date DESC`,
        [orderId]
      );

      res.status(200).json({
        success: true,
        data: {
          order,
          items,
          tracking
        }
      });
    } catch (error) {
      console.error('Get order details error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to retrieve order details',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  // Cancel order
  async cancelOrder(req, res) {
    const connection = await db.getConnection();
    
    try {
      const userId = req.user.userId;
      const { orderId } = req.params;
      const { reason } = req.body;

      await connection.beginTransaction();

      // Check if order exists and belongs to user
      const [orders] = await connection.query(
        'SELECT order_id, order_status FROM orders WHERE order_id = ? AND user_id = ?',
        [orderId, userId]
      );

      if (orders.length === 0) {
        await connection.rollback();
        return res.status(404).json({
          success: false,
          message: 'Order not found'
        });
      }

      const order = orders[0];

      // Check if order can be cancelled
      if (!['pending', 'confirmed'].includes(order.order_status)) {
        await connection.rollback();
        return res.status(400).json({
          success: false,
          message: 'Order cannot be cancelled at this stage'
        });
      }

      // Update order status
      await connection.query(
        'UPDATE orders SET order_status = ?, updated_at = NOW() WHERE order_id = ?',
        ['cancelled', orderId]
      );

      // Restore stock
      const [items] = await connection.query(
        'SELECT product_id, variant_id, quantity FROM order_items WHERE order_id = ?',
        [orderId]
      );

      for (const item of items) {
        if (item.variant_id) {
          await connection.query(
            'UPDATE product_variants SET stock_quantity = stock_quantity + ? WHERE variant_id = ?',
            [item.quantity, item.variant_id]
          );
        } else {
          await connection.query(
            'UPDATE products SET stock_quantity = stock_quantity + ? WHERE product_id = ?',
            [item.quantity, item.product_id]
          );
        }
      }

      // Add tracking entry
      await connection.query(
        `INSERT INTO order_tracking (order_id, status, status_date, notes)
         VALUES (?, 'cancelled', NOW(), ?)`,
        [orderId, reason || 'Cancelled by customer']
      );

      await connection.commit();

      res.status(200).json({
        success: true,
        message: 'Order cancelled successfully'
      });
    } catch (error) {
      await connection.rollback();
      console.error('Cancel order error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to cancel order',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    } finally {
      connection.release();
    }
  }

  // Process refund (admin/vendor)
  async processRefund(req, res) {
    const connection = await db.getConnection();
    
    try {
      const { orderId } = req.params;
      const { refundAmount, reason } = req.body;

      await connection.beginTransaction();

      const [orders] = await connection.query(
        'SELECT order_id, order_status, total_amount FROM orders WHERE order_id = ?',
        [orderId]
      );

      if (orders.length === 0) {
        await connection.rollback();
        return res.status(404).json({
          success: false,
          message: 'Order not found'
        });
      }

      const order = orders[0];

      if (refundAmount > order.total_amount) {
        await connection.rollback();
        return res.status(400).json({
          success: false,
          message: 'Refund amount cannot exceed order total'
        });
      }

      // Update order status
      await connection.query(
        'UPDATE orders SET order_status = ?, payment_status = ?, updated_at = NOW() WHERE order_id = ?',
        ['refunded', 'refunded', orderId]
      );

      // Create refund record
      await connection.query(
        `INSERT INTO refunds (order_id, refund_amount, refund_reason, refund_status, created_at)
         VALUES (?, ?, ?, 'completed', NOW())`,
        [orderId, refundAmount, reason]
      );

      // Add tracking entry
      await connection.query(
        `INSERT INTO order_tracking (order_id, status, status_date, notes)
         VALUES (?, 'refunded', NOW(), ?)`,
        [orderId, `Refund processed: $${refundAmount}`]
      );

      await connection.commit();

      res.status(200).json({
        success: true,
        message: 'Refund processed successfully'
      });
    } catch (error) {
      await connection.rollback();
      console.error('Process refund error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to process refund',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    } finally {
      connection.release();
    }
  }
}

module.exports = new OrderController();