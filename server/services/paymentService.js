const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
const Payment = require('../models/Payment');
const Order = require('../models/Order');
const { AppError } = require('../middleware/errorHandler');

/**
 * Payment Service
 * Handles payment processing with Stripe and other payment providers
 */

const paymentService = {
  // Create payment intent (Stripe)
  createPaymentIntent: async (orderId, amount, currency = 'usd') => {
    try {
      const order = await Order.findById(orderId);
      if (!order) {
        throw new AppError('Order not found', 404);
      }

      // Create Stripe payment intent
      const paymentIntent = await stripe.paymentIntents.create({
        amount: Math.round(amount * 100), // Convert to cents
        currency: currency.toLowerCase(),
        metadata: {
          orderId: orderId.toString(),
          orderNumber: order.orderNumber
        },
        automatic_payment_methods: {
          enabled: true
        }
      });

      // Create payment record
      const payment = new Payment({
        order: orderId,
        user: order.user,
        amount,
        currency,
        provider: 'stripe',
        transactionId: paymentIntent.id,
        status: 'pending',
        metadata: {
          clientSecret: paymentIntent.client_secret
        }
      });

      await payment.save();

      return {
        paymentId: payment._id,
        clientSecret: paymentIntent.client_secret,
        transactionId: paymentIntent.id
      };
    } catch (error) {
      console.error('Payment intent creation error:', error);
      throw new AppError('Failed to create payment intent', 500);
    }
  },

  // Confirm payment
  confirmPayment: async (paymentIntentId) => {
    try {
      const paymentIntent = await stripe.paymentIntents.retrieve(paymentIntentId);
      
      const payment = await Payment.findOne({ transactionId: paymentIntentId });
      if (!payment) {
        throw new AppError('Payment not found', 404);
      }

      if (paymentIntent.status === 'succeeded') {
        payment.status = 'completed';
        payment.paidAt = new Date();
        await payment.save();

        // Update order status
        const order = await Order.findById(payment.order);
        if (order) {
          order.paymentStatus = 'paid';
          order.orderStatus = 'processing';
          await order.save();
        }

        return {
          success: true,
          payment
        };
      } else {
        payment.status = 'failed';
        await payment.save();

        throw new AppError('Payment not successful', 400);
      }
    } catch (error) {
      console.error('Payment confirmation error:', error);
      throw error;
    }
  },

  // Create refund
  createRefund: async (paymentId, amount, reason = '') => {
    try {
      const payment = await Payment.findById(paymentId);
      if (!payment) {
        throw new AppError('Payment not found', 404);
      }

      if (payment.status !== 'completed') {
        throw new AppError('Only completed payments can be refunded', 400);
      }

      // Create Stripe refund
      const refund = await stripe.refunds.create({
        payment_intent: payment.transactionId,
        amount: amount ? Math.round(amount * 100) : undefined, // Partial or full refund
        reason: reason || 'requested_by_customer',
        metadata: {
          paymentId: paymentId.toString(),
          orderId: payment.order.toString()
        }
      });

      // Update payment record
      payment.refunds.push({
        amount: refund.amount / 100,
        reason,
        transactionId: refund.id,
        status: refund.status,
        createdAt: new Date()
      });

      const totalRefunded = payment.refunds.reduce((sum, r) => sum + r.amount, 0);
      
      if (totalRefunded >= payment.amount) {
        payment.status = 'refunded';
      } else {
        payment.status = 'partially_refunded';
      }

      await payment.save();

      // Update order
      const order = await Order.findById(payment.order);
      if (order) {
        order.paymentStatus = payment.status === 'refunded' ? 'refunded' : 'partially_refunded';
        await order.save();
      }

      return {
        success: true,
        refund: {
          id: refund.id,
          amount: refund.amount / 100,
          status: refund.status
        }
      };
    } catch (error) {
      console.error('Refund creation error:', error);
      throw new AppError('Failed to process refund', 500);
    }
  },

  // Get payment details
  getPaymentDetails: async (paymentId) => {
    try {
      const payment = await Payment.findById(paymentId)
        .populate('order')
        .populate('user', 'name email');

      if (!payment) {
        throw new AppError('Payment not found', 404);
      }

      // Get Stripe payment intent details
      if (payment.provider === 'stripe') {
        const paymentIntent = await stripe.paymentIntents.retrieve(payment.transactionId);
        
        return {
          ...payment.toObject(),
          providerDetails: {
            status: paymentIntent.status,
            paymentMethod: paymentIntent.payment_method,
            created: paymentIntent.created,
            charges: paymentIntent.charges
          }
        };
      }

      return payment;
    } catch (error) {
      console.error('Get payment details error:', error);
      throw error;
    }
  },

  // Process webhook from Stripe
  processStripeWebhook: async (event) => {
    try {
      switch (event.type) {
        case 'payment_intent.succeeded':
          await paymentService.handlePaymentSuccess(event.data.object);
          break;

        case 'payment_intent.payment_failed':
          await paymentService.handlePaymentFailure(event.data.object);
          break;

        case 'charge.refunded':
          await paymentService.handleRefundCompleted(event.data.object);
          break;

        case 'charge.dispute.created':
          await paymentService.handleDisputeCreated(event.data.object);
          break;

        default:
          console.log(`Unhandled event type: ${event.type}`);
      }

      return { received: true };
    } catch (error) {
      console.error('Webhook processing error:', error);
      throw error;
    }
  },

  // Handle successful payment
  handlePaymentSuccess: async (paymentIntent) => {
    try {
      const payment = await Payment.findOne({ transactionId: paymentIntent.id });
      if (payment && payment.status !== 'completed') {
        payment.status = 'completed';
        payment.paidAt = new Date();
        await payment.save();

        // Update order
        const order = await Order.findById(payment.order);
        if (order) {
          order.paymentStatus = 'paid';
          order.orderStatus = 'processing';
          await order.save();

          // Trigger notification
          const emailService = require('./emailService');
          const user = await require('../models/User').findById(order.user);
          if (user) {
            await emailService.sendOrderConfirmation(order, user);
          }
        }
      }
    } catch (error) {
      console.error('Payment success handler error:', error);
    }
  },

  // Handle failed payment
  handlePaymentFailure: async (paymentIntent) => {
    try {
      const payment = await Payment.findOne({ transactionId: paymentIntent.id });
      if (payment) {
        payment.status = 'failed';
        payment.metadata.failureReason = paymentIntent.last_payment_error?.message;
        await payment.save();

        // Update order
        const order = await Order.findById(payment.order);
        if (order) {
          order.paymentStatus = 'failed';
          await order.save();
        }
      }
    } catch (error) {
      console.error('Payment failure handler error:', error);
    }
  },

  // Handle refund completed
  handleRefundCompleted: async (charge) => {
    try {
      const payment = await Payment.findOne({ 
        'refunds.transactionId': charge.refunds.data[0].id 
      });

      if (payment) {
        const refundIndex = payment.refunds.findIndex(
          r => r.transactionId === charge.refunds.data[0].id
        );

        if (refundIndex !== -1) {
          payment.refunds[refundIndex].status = 'succeeded';
          await payment.save();
        }
      }
    } catch (error) {
      console.error('Refund completion handler error:', error);
    }
  },

  // Handle dispute created
  handleDisputeCreated: async (dispute) => {
    try {
      const payment = await Payment.findOne({ transactionId: dispute.payment_intent });
      
      if (payment) {
        payment.disputes.push({
          id: dispute.id,
          amount: dispute.amount / 100,
          reason: dispute.reason,
          status: dispute.status,
          evidence_due_by: new Date(dispute.evidence_details.due_by * 1000),
          createdAt: new Date()
        });
        await payment.save();

        // Notify admin about dispute
        console.log(`Dispute created for payment: ${payment._id}`);
      }
    } catch (error) {
      console.error('Dispute handler error:', error);
    }
  },

  // Get payment statistics
  getPaymentStatistics: async (filters = {}) => {
    try {
      const matchStage = {};

      if (filters.startDate || filters.endDate) {
        matchStage.createdAt = {};
        if (filters.startDate) matchStage.createdAt.$gte = new Date(filters.startDate);
        if (filters.endDate) matchStage.createdAt.$lte = new Date(filters.endDate);
      }

      if (filters.vendor) {
        matchStage.vendor = filters.vendor;
      }

      const stats = await Payment.aggregate([
        { $match: matchStage },
        {
          $group: {
            _id: '$status',
            count: { $sum: 1 },
            totalAmount: { $sum: '$amount' }
          }
        }
      ]);

      const totalStats = await Payment.aggregate([
        { $match: matchStage },
        {
          $group: {
            _id: null,
            totalPayments: { $sum: 1 },
            totalRevenue: { $sum: '$amount' },
            averageAmount: { $avg: '$amount' }
          }
        }
      ]);

      return {
        byStatus: stats,
        overall: totalStats[0] || {
          totalPayments: 0,
          totalRevenue: 0,
          averageAmount: 0
        }
      };
    } catch (error) {
      console.error('Payment statistics error:', error);
      throw new AppError('Failed to get payment statistics', 500);
    }
  },

  // Calculate platform fees
  calculatePlatformFees: async (orderId) => {
    try {
      const order = await Order.findById(orderId).populate('items.vendor');
      if (!order) {
        throw new AppError('Order not found', 404);
      }

      const fees = [];
      const platformFeeRate = parseFloat(process.env.PLATFORM_FEE_RATE) || 0.10; // 10% default

      for (const item of order.items) {
        const vendorAmount = item.price * item.quantity;
        const platformFee = vendorAmount * platformFeeRate;
        const vendorPayout = vendorAmount - platformFee;

        fees.push({
          vendor: item.vendor._id,
          vendorName: item.vendor.businessName,
          itemTotal: vendorAmount,
          platformFee,
          vendorPayout
        });
      }

      return {
        orderId,
        orderTotal: order.total,
        fees,
        totalPlatformFees: fees.reduce((sum, f) => sum + f.platformFee, 0),
        totalVendorPayouts: fees.reduce((sum, f) => sum + f.vendorPayout, 0)
      };
    } catch (error) {
      console.error('Platform fee calculation error:', error);
      throw error;
    }
  },

  // Create payout to vendor
  createVendorPayout: async (vendorId, amount) => {
    try {
      // This would integrate with Stripe Connect or similar
      // For now, just create a payout record
      const payout = {
        vendor: vendorId,
        amount,
        status: 'pending',
        scheduledFor: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days from now
        createdAt: new Date()
      };

      // In production, this would create actual payout via Stripe Connect
      console.log('Payout scheduled:', payout);

      return payout;
    } catch (error) {
      console.error('Vendor payout error:', error);
      throw new AppError('Failed to create vendor payout', 500);
    }
  }
};

module.exports = paymentService;