const nodemailer = require('nodemailer');
const ejs = require('ejs');
const path = require('path');
const fs = require('fs').promises;
const { AppError } = require('../middleware/errorHandler');

/**
 * Email Service
 * Handles all email operations for the marketplace
 */

// Email configuration
const emailConfig = {
  host: process.env.SMTP_HOST || 'smtp.gmail.com',
  port: parseInt(process.env.SMTP_PORT) || 587,
  secure: process.env.SMTP_SECURE === 'true',
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASSWORD
  }
};

// Create transporter
const transporter = nodemailer.createTransport(emailConfig);

// Verify transporter configuration
transporter.verify((error, success) => {
  if (error) {
    console.error('Email transporter verification failed:', error);
  } else {
    console.log('Email server is ready to send messages');
  }
});

// Email templates directory
const templatesDir = path.join(__dirname, '../templates/emails');

// Load and compile email template
const loadTemplate = async (templateName, data) => {
  try {
    const templatePath = path.join(templatesDir, `${templateName}.ejs`);
    const template = await fs.readFile(templatePath, 'utf-8');
    return ejs.render(template, data);
  } catch (error) {
    console.error(`Error loading email template ${templateName}:`, error);
    throw new AppError('Failed to load email template', 500);
  }
};

// Send email function
const sendEmail = async (options) => {
  try {
    const mailOptions = {
      from: `${process.env.APP_NAME || 'Multi-Vendor Marketplace'} &lt;${process.env.SMTP_FROM || emailConfig.auth.user}&gt;`,
      to: options.to,
      subject: options.subject,
      html: options.html,
      text: options.text,
      attachments: options.attachments || []
    };

    const info = await transporter.sendMail(mailOptions);
    console.log('Email sent:', info.messageId);
    return {
      success: true,
      messageId: info.messageId
    };
  } catch (error) {
    console.error('Email sending error:', error);
    throw new AppError('Failed to send email', 500);
  }
};

// Email service methods
const emailService = {
  // Send welcome email to new user
  sendWelcomeEmail: async (user) => {
    try {
      const html = await loadTemplate('welcome', {
        name: user.name,
        email: user.email,
        appName: process.env.APP_NAME || 'Multi-Vendor Marketplace',
        appUrl: process.env.APP_URL || 'http://localhost:3000'
      });

      await sendEmail({
        to: user.email,
        subject: 'Welcome to Our Marketplace!',
        html
      });
    } catch (error) {
      console.error('Welcome email error:', error);
      // Don't throw - email failure shouldn't break registration
    }
  },

  // Send email verification
  sendVerificationEmail: async (user, verificationToken) => {
    try {
      const verificationUrl = `${process.env.APP_URL || 'http://localhost:3000'}/verify-email?token=${verificationToken}`;
      
      const html = await loadTemplate('verification', {
        name: user.name,
        verificationUrl,
        appName: process.env.APP_NAME || 'Multi-Vendor Marketplace'
      });

      await sendEmail({
        to: user.email,
        subject: 'Verify Your Email Address',
        html
      });
    } catch (error) {
      console.error('Verification email error:', error);
      throw error;
    }
  },

  // Send password reset email
  sendPasswordResetEmail: async (user, resetToken) => {
    try {
      const resetUrl = `${process.env.APP_URL || 'http://localhost:3000'}/reset-password?token=${resetToken}`;
      
      const html = await loadTemplate('password-reset', {
        name: user.name,
        resetUrl,
        appName: process.env.APP_NAME || 'Multi-Vendor Marketplace',
        expiryTime: '1 hour'
      });

      await sendEmail({
        to: user.email,
        subject: 'Password Reset Request',
        html
      });
    } catch (error) {
      console.error('Password reset email error:', error);
      throw error;
    }
  },

  // Send order confirmation email
  sendOrderConfirmation: async (order, user) => {
    try {
      const html = await loadTemplate('order-confirmation', {
        name: user.name,
        orderId: order._id,
        orderNumber: order.orderNumber,
        items: order.items,
        subtotal: order.subtotal,
        tax: order.tax,
        shippingFee: order.shippingFee,
        total: order.total,
        shippingAddress: order.shippingAddress,
        estimatedDelivery: order.estimatedDelivery,
        trackingUrl: `${process.env.APP_URL || 'http://localhost:3000'}/orders/${order._id}`,
        appName: process.env.APP_NAME || 'Multi-Vendor Marketplace'
      });

      await sendEmail({
        to: user.email,
        subject: `Order Confirmation - ${order.orderNumber}`,
        html
      });
    } catch (error) {
      console.error('Order confirmation email error:', error);
    }
  },

  // Send order status update email
  sendOrderStatusUpdate: async (order, user, newStatus) => {
    try {
      const html = await loadTemplate('order-status-update', {
        name: user.name,
        orderId: order._id,
        orderNumber: order.orderNumber,
        status: newStatus,
        trackingUrl: `${process.env.APP_URL || 'http://localhost:3000'}/orders/${order._id}`,
        appName: process.env.APP_NAME || 'Multi-Vendor Marketplace'
      });

      await sendEmail({
        to: user.email,
        subject: `Order Update - ${order.orderNumber}`,
        html
      });
    } catch (error) {
      console.error('Order status email error:', error);
    }
  },

  // Send vendor application received email
  sendVendorApplicationReceived: async (vendor) => {
    try {
      const html = await loadTemplate('vendor-application-received', {
        name: vendor.businessName,
        email: vendor.email,
        appName: process.env.APP_NAME || 'Multi-Vendor Marketplace'
      });

      await sendEmail({
        to: vendor.email,
        subject: 'Vendor Application Received',
        html
      });
    } catch (error) {
      console.error('Vendor application email error:', error);
    }
  },

  // Send vendor approval email
  sendVendorApproval: async (vendor) => {
    try {
      const dashboardUrl = `${process.env.APP_URL || 'http://localhost:3000'}/vendor/dashboard`;
      
      const html = await loadTemplate('vendor-approval', {
        name: vendor.businessName,
        dashboardUrl,
        appName: process.env.APP_NAME || 'Multi-Vendor Marketplace'
      });

      await sendEmail({
        to: vendor.email,
        subject: 'Vendor Application Approved!',
        html
      });
    } catch (error) {
      console.error('Vendor approval email error:', error);
    }
  },

  // Send vendor rejection email
  sendVendorRejection: async (vendor, reason) => {
    try {
      const html = await loadTemplate('vendor-rejection', {
        name: vendor.businessName,
        reason,
        supportEmail: process.env.SUPPORT_EMAIL || 'support@marketplace.com',
        appName: process.env.APP_NAME || 'Multi-Vendor Marketplace'
      });

      await sendEmail({
        to: vendor.email,
        subject: 'Vendor Application Status',
        html
      });
    } catch (error) {
      console.error('Vendor rejection email error:', error);
    }
  },

  // Send new order notification to vendor
  sendVendorNewOrder: async (order, vendor) => {
    try {
      const html = await loadTemplate('vendor-new-order', {
        businessName: vendor.businessName,
        orderId: order._id,
        orderNumber: order.orderNumber,
        items: order.items.filter(item => item.vendor.toString() === vendor._id.toString()),
        orderUrl: `${process.env.APP_URL || 'http://localhost:3000'}/vendor/orders/${order._id}`,
        appName: process.env.APP_NAME || 'Multi-Vendor Marketplace'
      });

      await sendEmail({
        to: vendor.email,
        subject: `New Order - ${order.orderNumber}`,
        html
      });
    } catch (error) {
      console.error('Vendor new order email error:', error);
    }
  },

  // Send payment received confirmation
  sendPaymentConfirmation: async (payment, user) => {
    try {
      const html = await loadTemplate('payment-confirmation', {
        name: user.name,
        amount: payment.amount,
        paymentMethod: payment.method,
        transactionId: payment.transactionId,
        date: payment.createdAt,
        appName: process.env.APP_NAME || 'Multi-Vendor Marketplace'
      });

      await sendEmail({
        to: user.email,
        subject: 'Payment Confirmation',
        html
      });
    } catch (error) {
      console.error('Payment confirmation email error:', error);
    }
  },

  // Send refund notification
  sendRefundNotification: async (refund, user) => {
    try {
      const html = await loadTemplate('refund-notification', {
        name: user.name,
        amount: refund.amount,
        reason: refund.reason,
        orderNumber: refund.orderNumber,
        estimatedTime: '5-7 business days',
        appName: process.env.APP_NAME || 'Multi-Vendor Marketplace'
      });

      await sendEmail({
        to: user.email,
        subject: 'Refund Processed',
        html
      });
    } catch (error) {
      console.error('Refund notification email error:', error);
    }
  },

  // Send product review request
  sendReviewRequest: async (order, user) => {
    try {
      const html = await loadTemplate('review-request', {
        name: user.name,
        orderNumber: order.orderNumber,
        items: order.items,
        reviewUrl: `${process.env.APP_URL || 'http://localhost:3000'}/orders/${order._id}/review`,
        appName: process.env.APP_NAME || 'Multi-Vendor Marketplace'
      });

      await sendEmail({
        to: user.email,
        subject: 'How was your order?',
        html
      });
    } catch (error) {
      console.error('Review request email error:', error);
    }
  },

  // Send newsletter/promotional email
  sendNewsletter: async (recipients, subject, content) => {
    try {
      const html = await loadTemplate('newsletter', {
        content,
        unsubscribeUrl: `${process.env.APP_URL || 'http://localhost:3000'}/unsubscribe`,
        appName: process.env.APP_NAME || 'Multi-Vendor Marketplace'
      });

      // Send to multiple recipients (use BCC for privacy)
      const batchSize = 50;
      for (let i = 0; i < recipients.length; i += batchSize) {
        const batch = recipients.slice(i, i + batchSize);
        await sendEmail({
          to: process.env.SMTP_FROM || emailConfig.auth.user,
          bcc: batch.join(','),
          subject,
          html
        });
        
        // Add delay between batches to avoid rate limiting
        if (i + batchSize < recipients.length) {
          await new Promise(resolve => setTimeout(resolve, 1000));
        }
      }
    } catch (error) {
      console.error('Newsletter email error:', error);
      throw error;
    }
  },

  // Send custom email
  sendCustomEmail: async (to, subject, html, text = '') => {
    try {
      await sendEmail({ to, subject, html, text });
    } catch (error) {
      console.error('Custom email error:', error);
      throw error;
    }
  }
};

module.exports = emailService;