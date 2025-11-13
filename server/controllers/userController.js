// server/controllers/userController.js
const { sequelize } = require('../config/database');
const bcrypt = require('bcryptjs');
const { validationResult } = require('express-validator');

class UserController {
  // Get user profile
  async getProfile(req, res) {
    try {
      const userId = req.user.userId;
      
      const [users] = await sequelize.query(
        `SELECT id, username, email, firstName, lastName, phone, role,
         isActive, createdAt, updatedAt
         FROM Users WHERE id = :userId`,
        {
          replacements: { userId },
          type: sequelize.QueryTypes.SELECT
        }
      );

      if (!users) {
        return res.status(404).json({
          success: false,
          message: 'User not found'
        });
      }

      res.status(200).json({
        success: true,
        data: users
      });
    } catch (error) {
      console.error('Get profile error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to retrieve profile',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  // Update user profile
  async updateProfile(req, res) {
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
        firstName,
        lastName,
        phone
      } = req.body;

      await sequelize.query(
        `UPDATE Users SET
         firstName = COALESCE(:firstName, firstName),
         lastName = COALESCE(:lastName, lastName),
         phone = COALESCE(:phone, phone),
         updatedAt = GETDATE()
         WHERE id = :userId`,
        {
          replacements: {
            firstName,
            lastName,
            phone,
            userId
          },
          type: sequelize.QueryTypes.UPDATE
        }
      );

      // Get updated profile
      const [users] = await sequelize.query(
        `SELECT id, username, email, firstName, lastName, phone, role
         FROM Users WHERE id = :userId`,
        {
          replacements: { userId },
          type: sequelize.QueryTypes.SELECT
        }
      );

      res.status(200).json({
        success: true,
        message: 'Profile updated successfully',
        data: users
      });
    } catch (error) {
      console.error('Update profile error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to update profile',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  // Upload avatar
  async uploadAvatar(req, res) {
    try {
      if (!req.file) {
        return res.status(400).json({
          success: false,
          message: 'No file uploaded'
        });
      }

      const userId = req.user.userId;
      const avatarPath = `/uploads/users/${req.file.filename}`;

      // Update user's avatar in database
      await sequelize.query(
        'UPDATE Users SET avatar = :avatarPath, updatedAt = GETDATE() WHERE id = :userId',
        {
          replacements: { avatarPath, userId },
          type: sequelize.QueryTypes.UPDATE
        }
      );

      res.status(200).json({
        success: true,
        message: 'Avatar uploaded successfully',
        data: { avatar: avatarPath }
      });
    } catch (error) {
      console.error('Avatar upload error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to upload avatar',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  // Get user orders
  async getOrders(req, res) {
    try {
      const userId = req.user.userId;
      const { page = 1, limit = 10, status } = req.query;
      const offset = (page - 1) * limit;

      let query = `
        SELECT o.id, o.orderNumber, o.total, o.status,
               o.paymentStatus, o.createdAt, o.updatedAt,
               COUNT(oi.id) as itemCount
        FROM Orders o
        LEFT JOIN OrderItems oi ON o.id = oi.orderId
        WHERE o.customerId = :userId
      `;
      
      const replacements = { userId, limit: parseInt(limit), offset: parseInt(offset) };

      if (status) {
        query += ' AND o.status = :status';
        replacements.status = status;
      }

      query += ' GROUP BY o.id, o.orderNumber, o.total, o.status, o.paymentStatus, o.createdAt, o.updatedAt';
      query += ' ORDER BY o.createdAt DESC';
      query += ' OFFSET :offset ROWS FETCH NEXT :limit ROWS ONLY';

      const orders = await sequelize.query(query, {
        replacements,
        type: sequelize.QueryTypes.SELECT
      });

      // Get total count
      let countQuery = 'SELECT COUNT(*) as total FROM Orders WHERE customerId = :userId';
      const countReplacements = { userId };
      
      if (status) {
        countQuery += ' AND status = :status';
        countReplacements.status = status;
      }

      const [countResult] = await sequelize.query(countQuery, {
        replacements: countReplacements,
        type: sequelize.QueryTypes.SELECT
      });
      
      const total = countResult.total;

      res.status(200).json({
        success: true,
        data: {
          orders,
          pagination: {
            page: parseInt(page),
            limit: parseInt(limit),
            total,
            totalPages: Math.ceil(total / limit)
          }
        }
      });
    } catch (error) {
      console.error('Get orders error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to retrieve orders',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  // Delete account
  async deleteAccount(req, res) {
    try {
      const userId = req.user.userId;
      const { password } = req.body;

      // Verify password
      const [user] = await sequelize.query(
        'SELECT password FROM Users WHERE id = :userId',
        {
          replacements: { userId },
          type: sequelize.QueryTypes.SELECT
        }
      );

      if (!user) {
        return res.status(404).json({
          success: false,
          message: 'User not found'
        });
      }

      const isPasswordValid = await bcrypt.compare(password, user.password);
      
      if (!isPasswordValid) {
        return res.status(401).json({
          success: false,
          message: 'Incorrect password'
        });
      }

      // Soft delete - set account status to inactive
      await sequelize.query(
        `UPDATE Users SET
         isActive = 0,
         email = CONCAT('deleted_', CAST(id AS NVARCHAR), '_', email),
         updatedAt = GETDATE()
         WHERE id = :userId`,
        {
          replacements: { userId },
          type: sequelize.QueryTypes.UPDATE
        }
      );

      // Clear refresh token cookie
      res.clearCookie('refreshToken');

      res.status(200).json({
        success: true,
        message: 'Account deleted successfully'
      });
    } catch (error) {
      console.error('Delete account error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to delete account',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }
}

module.exports = new UserController();