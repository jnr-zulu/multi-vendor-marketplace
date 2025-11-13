const Notification = require('../models/Notification');
const User = require('../models/User');
const { AppError } = require('../middleware/errorHandler');

/**
 * Notification Service
 * Handles in-app notifications, push notifications, and real-time updates
 */

// In-memory store for WebSocket connections (in production, use Redis)
const activeConnections = new Map();

const notificationService = {
  // Create notification
  createNotification: async (data) => {
    try {
      const {
        recipient,
        type,
        title,
        message,
        link,
        metadata = {},
        priority = 'normal'
      } = data;

      const notification = new Notification({
        recipient,
        type,
        title,
        message,
        link,
        metadata,
        priority,
        read: false
      });

      await notification.save();

      // Send real-time notification via WebSocket
      notificationService.sendRealTimeNotification(recipient, notification);

      // Send push notification if user has enabled it
      await notificationService.sendPushNotification(recipient, notification);

      return notification;
    } catch (error) {
      console.error('Create notification error:', error);
      throw new AppError('Failed to create notification', 500);
    }
  },

  // Create multiple notifications
  createBulkNotifications: async (recipients, data) => {
    try {
      const notifications = recipients.map(recipient => ({
        recipient,
        type: data.type,
        title: data.title,
        message: data.message,
        link: data.link,
        metadata: data.metadata || {},
        priority: data.priority || 'normal',
        read: false
      }));

      const created = await Notification.insertMany(notifications);

      // Send real-time notifications
      for (const notification of created) {
        notificationService.sendRealTimeNotification(
          notification.recipient,
          notification
        );
      }

      return created;
    } catch (error) {
      console.error('Bulk notification error:', error);
      throw new AppError('Failed to create bulk notifications', 500);
    }
  },

  // Get user notifications
  getUserNotifications: async (userId, options = {}) => {
    try {
      const {
        page = 1,
        limit = 20,
        unreadOnly = false,
        type = null
      } = options;

      const query = { recipient: userId };
      if (unreadOnly) query.read = false;
      if (type) query.type = type;

      const notifications = await Notification.find(query)
        .sort({ createdAt: -1 })
        .limit(limit)
        .skip((page - 1) * limit);

      const total = await Notification.countDocuments(query);
      const unreadCount = await Notification.countDocuments({
        recipient: userId,
        read: false
      });

      return {
        notifications,
        pagination: {
          total,
          page,
          pages: Math.ceil(total / limit),
          limit
        },
        unreadCount
      };
    } catch (error) {
      console.error('Get notifications error:', error);
      throw new AppError('Failed to get notifications', 500);
    }
  },

  // Mark notification as read
  markAsRead: async (notificationId, userId) => {
    try {
      const notification = await Notification.findOneAndUpdate(
        { _id: notificationId, recipient: userId },
        { read: true, readAt: new Date() },
        { new: true }
      );

      if (!notification) {
        throw new AppError('Notification not found', 404);
      }

      return notification;
    } catch (error) {
      console.error('Mark as read error:', error);
      throw error;
    }
  },

  // Mark all notifications as read
  markAllAsRead: async (userId) => {
    try {
      const result = await Notification.updateMany(
        { recipient: userId, read: false },
        { read: true, readAt: new Date() }
      );

      return {
        success: true,
        modifiedCount: result.modifiedCount
      };
    } catch (error) {
      console.error('Mark all as read error:', error);
      throw new AppError('Failed to mark all as read', 500);
    }
  },

  // Delete notification
  deleteNotification: async (notificationId, userId) => {
    try {
      const notification = await Notification.findOneAndDelete({
        _id: notificationId,
        recipient: userId
      });

      if (!notification) {
        throw new AppError('Notification not found', 404);
      }

      return { success: true };
    } catch (error) {
      console.error('Delete notification error:', error);
      throw error;
    }
  },

  // Delete all notifications for user
  deleteAllNotifications: async (userId) => {
    try {
      const result = await Notification.deleteMany({ recipient: userId });

      return {
        success: true,
        deletedCount: result.deletedCount
      };
    } catch (error) {
      console.error('Delete all notifications error:', error);
      throw new AppError('Failed to delete notifications', 500);
    }
  },

  // Send real-time notification via WebSocket
  sendRealTimeNotification: (userId, notification) => {
    try {
      const userConnections = activeConnections.get(userId.toString());
      
      if (userConnections && userConnections.length > 0) {
        const payload = JSON.stringify({
          type: 'notification',
          data: notification
        });

        userConnections.forEach(ws => {
          if (ws.readyState === 1) { // WebSocket.OPEN
            ws.send(payload);
          }
        });
      }
    } catch (error) {
      console.error('Real-time notification error:', error);
    }
  },

  // Register WebSocket connection
  registerConnection: (userId, ws) => {
    const userIdStr = userId.toString();
    
    if (!activeConnections.has(userIdStr)) {
      activeConnections.set(userIdStr, []);
    }
    
    activeConnections.get(userIdStr).push(ws);

    // Remove connection on close
    ws.on('close', () => {
      notificationService.removeConnection(userId, ws);
    });
  },

  // Remove WebSocket connection
  removeConnection: (userId, ws) => {
    const userIdStr = userId.toString();
    const connections = activeConnections.get(userIdStr);
    
    if (connections) {
      const filtered = connections.filter(conn => conn !== ws);
      
      if (filtered.length > 0) {
        activeConnections.set(userIdStr, filtered);
      } else {
        activeConnections.delete(userIdStr);
      }
    }
  },

  // Send push notification (integrate with Firebase Cloud Messaging or similar)
  sendPushNotification: async (userId, notification) => {
    try {
      const user = await User.findById(userId);
      
      if (!user || !user.notificationSettings?.pushEnabled) {
        return;
      }

      // Check if user has push tokens
      if (!user.pushTokens || user.pushTokens.length === 0) {
        return;
      }

      // In production, integrate with Firebase Cloud Messaging, OneSignal, etc.
      const pushPayload = {
        title: notification.title,
        body: notification.message,
        data: {
          notificationId: notification._id.toString(),
          type: notification.type,
          link: notification.link
        }
      };

      console.log('Push notification sent:', pushPayload);

      // Example with Firebase (pseudo-code):
      // const admin = require('firebase-admin');
      // await admin.messaging().sendMulticast({
      //   tokens: user.pushTokens,
      //   notification: pushPayload,
      //   data: pushPayload.data
      // });

    } catch (error) {
      console.error('Push notification error:', error);
    }
  },

  // Notification templates for common events
  notifications: {
    // Order notifications
    orderPlaced: async (order, userId) => {
      return await notificationService.createNotification({
        recipient: userId,
        type: 'order',
        title: 'Order Placed Successfully',
        message: `Your order #${order.orderNumber} has been placed successfully.`,
        link: `/orders/${order._id}`,
        metadata: { orderId: order._id, orderNumber: order.orderNumber },
        priority: 'high'
      });
    },

    orderStatusUpdate: async (order, userId, newStatus) => {
      return await notificationService.createNotification({
        recipient: userId,
        type: 'order',
        title: 'Order Status Updated',
        message: `Your order #${order.orderNumber} is now ${newStatus}.`,
        link: `/orders/${order._id}`,
        metadata: { orderId: order._id, status: newStatus }
      });
    },

    orderDelivered: async (order, userId) => {
      return await notificationService.createNotification({
        recipient: userId,
        type: 'order',
        title: 'Order Delivered',
        message: `Your order #${order.orderNumber} has been delivered!`,
        link: `/orders/${order._id}`,
        metadata: { orderId: order._id },
        priority: 'high'
      });
    },

    // Vendor notifications
    newOrderForVendor: async (order, vendorId) => {
      return await notificationService.createNotification({
        recipient: vendorId,
        type: 'vendor',
        title: 'New Order Received',
        message: `You have received a new order #${order.orderNumber}.`,
        link: `/vendor/orders/${order._id}`,
        metadata: { orderId: order._id, orderNumber: order.orderNumber },
        priority: 'high'
      });
    },

    vendorApplicationApproved: async (vendorId) => {
      return await notificationService.createNotification({
        recipient: vendorId,
        type: 'vendor',
        title: 'Application Approved',
        message: 'Congratulations! Your vendor application has been approved.',
        link: '/vendor/dashboard',
        priority: 'high'
      });
    },

    vendorApplicationRejected: async (vendorId, reason) => {
      return await notificationService.createNotification({
        recipient: vendorId,
        type: 'vendor',
        title: 'Application Status Update',
        message: `Your vendor application has been reviewed. Reason: ${reason}`,
        link: '/vendor/application',
        metadata: { reason }
      });
    },

    lowStockAlert: async (product, vendorId) => {
      return await notificationService.createNotification({
        recipient: vendorId,
        type: 'inventory',
        title: 'Low Stock Alert',
        message: `${product.name} is running low on stock (${product.stock} remaining).`,
        link: `/vendor/products/${product._id}`,
        metadata: { productId: product._id, stock: product.stock },
        priority: 'high'
      });
    },

    // Payment notifications
    paymentReceived: async (payment, userId) => {
      return await notificationService.createNotification({
        recipient: userId,
        type: 'payment',
        title: 'Payment Received',
        message: `We have received your payment of $${payment.amount.toFixed(2)}.`,
        link: `/payments/${payment._id}`,
        metadata: { paymentId: payment._id, amount: payment.amount }
      });
    },

    refundProcessed: async (refund, userId) => {
      return await notificationService.createNotification({
        recipient: userId,
        type: 'payment',
        title: 'Refund Processed',
        message: `Your refund of $${refund.amount.toFixed(2)} has been processed.`,
        link: `/refunds/${refund._id}`,
        metadata: { refundId: refund._id, amount: refund.amount },
        priority: 'high'
      });
    },

    // Review notifications
    newReview: async (review, vendorId) => {
      return await notificationService.createNotification({
        recipient: vendorId,
        type: 'review',
        title: 'New Product Review',
        message: `You have received a new ${review.rating}-star review.`,
        link: `/vendor/reviews/${review._id}`,
        metadata: { reviewId: review._id, rating: review.rating }
      });
    },

    // System notifications
    accountVerified: async (userId) => {
      return await notificationService.createNotification({
        recipient: userId,
        type: 'account',
        title: 'Account Verified',
        message: 'Your account has been successfully verified!',
        link: '/profile',
        priority: 'high'
      });
    },

    passwordChanged: async (userId) => {
      return await notificationService.createNotification({
        recipient: userId,
        type: 'security',
        title: 'Password Changed',
        message: 'Your password has been changed successfully.',
        link: '/settings/security',
        priority: 'high'
      });
    },

    suspiciousActivity: async (userId, activity) => {
      return await notificationService.createNotification({
        recipient: userId,
        type: 'security',
        title: 'Suspicious Activity Detected',
        message: `Suspicious activity detected: ${activity}. Please review your account.`,
        link: '/settings/security',
        metadata: { activity },
        priority: 'urgent'
      });
    },

    // Promotional notifications
    promotionalOffer: async (userIds, offer) => {
      return await notificationService.createBulkNotifications(userIds, {
        type: 'promotion',
        title: offer.title,
        message: offer.message,
        link: offer.link,
        metadata: { offerId: offer.id, discount: offer.discount }
      });
    }
  },

  // Get notification statistics
  getNotificationStats: async (userId) => {
    try {
      const stats = await Notification.aggregate([
        { $match: { recipient: userId } },
        {
          $group: {
            _id: '$type',
            total: { $sum: 1 },
            unread: {
              $sum: { $cond: [{ $eq: ['$read', false] }, 1, 0] }
            }
          }
        }
      ]);

      const totalUnread = await Notification.countDocuments({
        recipient: userId,
        read: false
      });

      return {
        byType: stats,
        totalUnread
      };
    } catch (error) {
      console.error('Notification stats error:', error);
      throw new AppError('Failed to get notification statistics', 500);
    }
  },

  // Clean up old notifications (run periodically)
  cleanupOldNotifications: async (daysToKeep = 90) => {
    try {
      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - daysToKeep);

      const result = await Notification.deleteMany({
        createdAt: { $lt: cutoffDate },
        read: true
      });

      console.log(`Cleaned up ${result.deletedCount} old notifications`);
      return result.deletedCount;
    } catch (error) {
      console.error('Notification cleanup error:', error);
    }
  }
};

// Run cleanup daily
setInterval(() => {
  notificationService.cleanupOldNotifications();
}, 24 * 60 * 60 * 1000);

module.exports = notificationService;