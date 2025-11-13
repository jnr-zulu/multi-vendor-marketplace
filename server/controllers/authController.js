// server/controllers/authController.js
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const sql = require('mssql');
const jwtConfig = require('../config/jwt');
const emailService = require('../services/emailService');
const { validationResult } = require('express-validator');

// Database configuration
const config = {
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  server: process.env.DB_SERVER || 'localhost',
  database: process.env.DB_NAME,
  options: {
    encrypt: true,
    trustServerCertificate: true
  }
};

class AuthController {
  // Register new user
  async register(req, res) {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          errors: errors.array()
        });
      }

      const { firstName, lastName, email, password, phoneNumber, role } = req.body;

      const pool = await sql.connect(config);

      // Check if user exists
      const existingUser = await pool.request()
        .input('email', sql.VarChar, email)
        .query('SELECT userId FROM Users WHERE email = @email');

      if (existingUser.recordset.length > 0) {
        await pool.close();
        return res.status(409).json({
          success: false,
          message: 'User with this email already exists'
        });
      }

      // Hash password
      const hashedPassword = await bcrypt.hash(password, jwtConfig.security?.bcryptRounds || 12);

      // Generate verification token
      const verificationToken = crypto.randomBytes(32).toString('hex');
      const verificationTokenExpiry = new Date(Date.now() + 24 * 60 * 60 * 1000);

      // Insert user
      const result = await pool.request()
        .input('firstName', sql.VarChar, firstName)
        .input('lastName', sql.VarChar, lastName)
        .input('email', sql.VarChar, email)
        .input('passwordHash', sql.VarChar, hashedPassword)
        .input('phoneNumber', sql.VarChar, phoneNumber || null)
        .input('role', sql.VarChar, role || 'customer')
        .input('verificationToken', sql.VarChar, verificationToken)
        .input('verificationExpiry', sql.DateTime, verificationTokenExpiry)
        .query(`
          INSERT INTO Users (firstName, lastName, email, passwordHash, phoneNumber, role, 
            emailVerificationToken, emailVerificationExpiry, createdAt)
          VALUES (@firstName, @lastName, @email, @passwordHash, @phoneNumber, @role,
            @verificationToken, @verificationExpiry, GETDATE());
          SELECT SCOPE_IDENTITY() AS userId;
        `);

      const userId = result.recordset[0].userId;
      await pool.close();

      // Send verification email
      await emailService.sendVerificationEmail(email, firstName, verificationToken);

      res.status(201).json({
        success: true,
        message: 'Registration successful. Please check your email to verify your account.',
        data: { userId, email, firstName, lastName, role: role || 'customer' }
      });

    } catch (error) {
      console.error('Registration error:', error);
      res.status(500).json({
        success: false,
        message: 'Registration failed. Please try again.',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  // Login user
  async login(req, res) {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          errors: errors.array()
        });
      }

      const { email, password } = req.body;
      const pool = await sql.connect(config);

      const result = await pool.request()
        .input('email', sql.VarChar, email)
        .query(`
          SELECT userId, firstName, lastName, email, passwordHash, role,
            isEmailVerified, accountStatus, failedLoginAttempts, accountLockedUntil
          FROM Users WHERE email = @email
        `);

      if (result.recordset.length === 0) {
        await pool.close();
        return res.status(401).json({
          success: false,
          message: 'Invalid email or password'
        });
      }

      const user = result.recordset[0];

      // Check account lock
      if (user.accountLockedUntil && new Date(user.accountLockedUntil) > new Date()) {
        const lockoutMinutes = Math.ceil((new Date(user.accountLockedUntil) - new Date()) / 60000);
        await pool.close();
        return res.status(423).json({
          success: false,
          message: `Account is locked. Try again in ${lockoutMinutes} minutes.`
        });
      }

      // Check account status
      if (user.accountStatus !== 'active') {
        await pool.close();
        return res.status(403).json({
          success: false,
          message: 'Account is not active. Please contact support.'
        });
      }

      // Verify password
      const isPasswordValid = await bcrypt.compare(password, user.passwordHash);

      if (!isPasswordValid) {
        const failedAttempts = (user.failedLoginAttempts || 0) + 1;
        const maxAttempts = 5;

        if (failedAttempts >= maxAttempts) {
          const lockoutUntil = new Date(Date.now() + 15 * 60 * 1000);
          await pool.request()
            .input('attempts', sql.Int, failedAttempts)
            .input('lockout', sql.DateTime, lockoutUntil)
            .input('userId', sql.Int, user.userId)
            .query('UPDATE Users SET failedLoginAttempts = @attempts, accountLockedUntil = @lockout WHERE userId = @userId');

          await pool.close();
          return res.status(423).json({
            success: false,
            message: 'Account locked due to multiple failed login attempts. Try again in 15 minutes.'
          });
        }

        await pool.request()
          .input('attempts', sql.Int, failedAttempts)
          .input('userId', sql.Int, user.userId)
          .query('UPDATE Users SET failedLoginAttempts = @attempts WHERE userId = @userId');

        await pool.close();
        return res.status(401).json({
          success: false,
          message: 'Invalid email or password',
          attemptsRemaining: maxAttempts - failedAttempts
        });
      }

      // Check email verification
      if (!user.isEmailVerified) {
        await pool.close();
        return res.status(403).json({
          success: false,
          message: 'Please verify your email before logging in.',
          requiresVerification: true
        });
      }

      // Reset failed attempts
      await pool.request()
        .input('userId', sql.Int, user.userId)
        .query('UPDATE Users SET failedLoginAttempts = 0, accountLockedUntil = NULL, lastLogin = GETDATE() WHERE userId = @userId');

      // Generate tokens
      const accessToken = jwt.sign(
        { userId: user.userId, email: user.email, role: user.role },
        jwtConfig.accessTokenSecret,
        jwtConfig.accessTokenOptions
      );

      const refreshToken = jwt.sign(
        { userId: user.userId, email: user.email, role: user.role },
        jwtConfig.refreshTokenSecret,
        jwtConfig.refreshTokenOptions
      );

      // Store refresh token
      const refreshTokenExpiry = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
      await pool.request()
        .input('userId', sql.Int, user.userId)
        .input('token', sql.VarChar, refreshToken)
        .input('expiry', sql.DateTime, refreshTokenExpiry)
        .query('INSERT INTO RefreshTokens (userId, token, expiresAt) VALUES (@userId, @token, @expiry)');

      await pool.close();

      res.cookie('refreshToken', refreshToken, jwtConfig.cookieOptions);

      res.status(200).json({
        success: true,
        message: 'Login successful',
        data: {
          user: {
            userId: user.userId,
            firstName: user.firstName,
            lastName: user.lastName,
            email: user.email,
            role: user.role
          },
          accessToken
        }
      });

    } catch (error) {
      console.error('Login error:', error);
      res.status(500).json({
        success: false,
        message: 'Login failed. Please try again.',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  // Logout user
  async logout(req, res) {
    try {
      const refreshToken = req.cookies.refreshToken;

      if (refreshToken) {
        const pool = await sql.connect(config);
        await pool.request()
          .input('token', sql.VarChar, refreshToken)
          .query('DELETE FROM RefreshTokens WHERE token = @token');
        await pool.close();
      }

      res.clearCookie('refreshToken', jwtConfig.cookieOptions);

      res.status(200).json({
        success: true,
        message: 'Logout successful'
      });

    } catch (error) {
      console.error('Logout error:', error);
      res.status(500).json({
        success: false,
        message: 'Logout failed. Please try again.',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  // Refresh access token
  async refreshToken(req, res) {
    try {
      const refreshToken = req.cookies.refreshToken;

      if (!refreshToken) {
        return res.status(401).json({
          success: false,
          message: 'Refresh token not found'
        });
      }

      const pool = await sql.connect(config);

      const tokenResult = await pool.request()
        .input('token', sql.VarChar, refreshToken)
        .query('SELECT userId, expiresAt FROM RefreshTokens WHERE token = @token');

      if (tokenResult.recordset.length === 0) {
        await pool.close();
        return res.status(401).json({
          success: false,
          message: 'Invalid refresh token'
        });
      }

      const tokenData = tokenResult.recordset[0];

      if (new Date(tokenData.expiresAt) < new Date()) {
        await pool.request()
          .input('token', sql.VarChar, refreshToken)
          .query('DELETE FROM RefreshTokens WHERE token = @token');
        await pool.close();
        return res.status(401).json({
          success: false,
          message: 'Refresh token expired'
        });
      }

      let decoded;
      try {
        decoded = jwt.verify(refreshToken, jwtConfig.refreshTokenSecret);
      } catch (error) {
        await pool.request()
          .input('token', sql.VarChar, refreshToken)
          .query('DELETE FROM RefreshTokens WHERE token = @token');
        await pool.close();
        return res.status(401).json({
          success: false,
          message: 'Invalid refresh token'
        });
      }

      const userResult = await pool.request()
        .input('userId', sql.Int, decoded.userId)
        .query('SELECT userId, email, role, accountStatus FROM Users WHERE userId = @userId');

      await pool.close();

      if (userResult.recordset.length === 0 || userResult.recordset[0].accountStatus !== 'active') {
        return res.status(401).json({
          success: false,
          message: 'User not found or account inactive'
        });
      }

      const user = userResult.recordset[0];

      const accessToken = jwt.sign(
        { userId: user.userId, email: user.email, role: user.role },
        jwtConfig.accessTokenSecret,
        jwtConfig.accessTokenOptions
      );

      res.status(200).json({
        success: true,
        message: 'Token refreshed successfully',
        data: { accessToken }
      });

    } catch (error) {
      console.error('Token refresh error:', error);
      res.status(500).json({
        success: false,
        message: 'Token refresh failed',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  // Verify email
  async verifyEmail(req, res) {
    try {
      const { token } = req.params;
      const pool = await sql.connect(config);

      const result = await pool.request()
        .input('token', sql.VarChar, token)
        .query(`
          SELECT userId, email, firstName, emailVerificationExpiry
          FROM Users WHERE emailVerificationToken = @token
        `);

      if (result.recordset.length === 0) {
        await pool.close();
        return res.status(400).json({
          success: false,
          message: 'Invalid verification token'
        });
      }

      const user = result.recordset[0];

      if (new Date(user.emailVerificationExpiry) < new Date()) {
        await pool.close();
        return res.status(400).json({
          success: false,
          message: 'Verification token has expired. Please request a new one.',
          expired: true
        });
      }

      await pool.request()
        .input('userId', sql.Int, user.userId)
        .query(`
          UPDATE Users SET isEmailVerified = 1, emailVerificationToken = NULL,
          emailVerificationExpiry = NULL WHERE userId = @userId
        `);

      await pool.close();

      res.status(200).json({
        success: true,
        message: 'Email verified successfully. You can now log in.'
      });

    } catch (error) {
      console.error('Email verification error:', error);
      res.status(500).json({
        success: false,
        message: 'Email verification failed',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  // Resend verification email
  async resendVerification(req, res) {
    try {
      const { email } = req.body;
      const pool = await sql.connect(config);

      const result = await pool.request()
        .input('email', sql.VarChar, email)
        .query('SELECT userId, firstName, email, isEmailVerified FROM Users WHERE email = @email');

      if (result.recordset.length === 0) {
        await pool.close();
        return res.status(404).json({
          success: false,
          message: 'User not found'
        });
      }

      const user = result.recordset[0];

      if (user.isEmailVerified) {
        await pool.close();
        return res.status(400).json({
          success: false,
          message: 'Email is already verified'
        });
      }

      const verificationToken = crypto.randomBytes(32).toString('hex');
      const verificationTokenExpiry = new Date(Date.now() + 24 * 60 * 60 * 1000);

      await pool.request()
        .input('token', sql.VarChar, verificationToken)
        .input('expiry', sql.DateTime, verificationTokenExpiry)
        .input('userId', sql.Int, user.userId)
        .query('UPDATE Users SET emailVerificationToken = @token, emailVerificationExpiry = @expiry WHERE userId = @userId');

      await pool.close();

      await emailService.sendVerificationEmail(user.email, user.firstName, verificationToken);

      res.status(200).json({
        success: true,
        message: 'Verification email sent successfully'
      });

    } catch (error) {
      console.error('Resend verification error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to resend verification email',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  // Request password reset
  async forgotPassword(req, res) {
    try {
      const { email } = req.body;
      const pool = await sql.connect(config);

      const result = await pool.request()
        .input('email', sql.VarChar, email)
        .query('SELECT userId, firstName, email FROM Users WHERE email = @email');

      if (result.recordset.length === 0) {
        await pool.close();
        return res.status(200).json({
          success: true,
          message: 'If an account exists with this email, a password reset link has been sent.'
        });
      }

      const user = result.recordset[0];

      const resetToken = crypto.randomBytes(32).toString('hex');
      const resetTokenExpiry = new Date(Date.now() + 60 * 60 * 1000);

      await pool.request()
        .input('token', sql.VarChar, resetToken)
        .input('expiry', sql.DateTime, resetTokenExpiry)
        .input('userId', sql.Int, user.userId)
        .query('UPDATE Users SET passwordResetToken = @token, passwordResetExpiry = @expiry WHERE userId = @userId');

      await pool.close();

      await emailService.sendPasswordResetEmail(user.email, user.firstName, resetToken);

      res.status(200).json({
        success: true,
        message: 'If an account exists with this email, a password reset link has been sent.'
      });

    } catch (error) {
      console.error('Forgot password error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to process password reset request',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  // Reset password
  async resetPassword(req, res) {
    try {
      const { token } = req.params;
      const { password } = req.body;

      if (!password || password.length < 8) {
        return res.status(400).json({
          success: false,
          message: 'Password must be at least 8 characters long'
        });
      }

      const pool = await sql.connect(config);

      const result = await pool.request()
        .input('token', sql.VarChar, token)
        .query('SELECT userId, passwordResetExpiry FROM Users WHERE passwordResetToken = @token');

      if (result.recordset.length === 0) {
        await pool.close();
        return res.status(400).json({
          success: false,
          message: 'Invalid reset token'
        });
      }

      const user = result.recordset[0];

      if (new Date(user.passwordResetExpiry) < new Date()) {
        await pool.close();
        return res.status(400).json({
          success: false,
          message: 'Reset token has expired. Please request a new one.',
          expired: true
        });
      }

      const hashedPassword = await bcrypt.hash(password, jwtConfig.security?.bcryptRounds || 12);

      await pool.request()
        .input('passwordHash', sql.VarChar, hashedPassword)
        .input('userId', sql.Int, user.userId)
        .query(`
          UPDATE Users SET passwordHash = @passwordHash, passwordResetToken = NULL,
          passwordResetExpiry = NULL WHERE userId = @userId
        `);

      await pool.request()
        .input('userId', sql.Int, user.userId)
        .query('DELETE FROM RefreshTokens WHERE userId = @userId');

      await pool.close();

      res.status(200).json({
        success: true,
        message: 'Password reset successfully. Please log in with your new password.'
      });

    } catch (error) {
      console.error('Reset password error:', error);
      res.status(500).json({
        success: false,
        message: 'Password reset failed',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  // Change password
  async changePassword(req, res) {
    try {
      const userId = req.user.userId;
      const { currentPassword, newPassword } = req.body;

      if (!newPassword || newPassword.length < 8) {
        return res.status(400).json({
          success: false,
          message: 'New password must be at least 8 characters long'
        });
      }

      const pool = await sql.connect(config);

      const result = await pool.request()
        .input('userId', sql.Int, userId)
        .query('SELECT passwordHash FROM Users WHERE userId = @userId');

      if (result.recordset.length === 0) {
        await pool.close();
        return res.status(404).json({
          success: false,
          message: 'User not found'
        });
      }

      const isPasswordValid = await bcrypt.compare(currentPassword, result.recordset[0].passwordHash);

      if (!isPasswordValid) {
        await pool.close();
        return res.status(401).json({
          success: false,
          message: 'Current password is incorrect'
        });
      }

      const hashedPassword = await bcrypt.hash(newPassword, jwtConfig.security?.bcryptRounds || 12);

      await pool.request()
        .input('passwordHash', sql.VarChar, hashedPassword)
        .input('userId', sql.Int, userId)
        .query('UPDATE Users SET passwordHash = @passwordHash WHERE userId = @userId');

      const currentRefreshToken = req.cookies.refreshToken;
      await pool.request()
        .input('userId', sql.Int, userId)
        .input('currentToken', sql.VarChar, currentRefreshToken)
        .query('DELETE FROM RefreshTokens WHERE userId = @userId AND token != @currentToken');

      await pool.close();

      res.status(200).json({
        success: true,
        message: 'Password changed successfully'
      });

    } catch (error) {
      console.error('Change password error:', error);
      res.status(500).json({
        success: false,
        message: 'Password change failed',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  // Get current user
  async getCurrentUser(req, res) {
    try {
      const userId = req.user.userId;
      const pool = await sql.connect(config);

      const result = await pool.request()
        .input('userId', sql.Int, userId)
        .query(`
          SELECT userId, firstName, lastName, email, phoneNumber, role, 
            isEmailVerified, accountStatus, createdAt, lastLogin
          FROM Users WHERE userId = @userId
        `);

      await pool.close();

      if (result.recordset.length === 0) {
        return res.status(404).json({
          success: false,
          message: 'User not found'
        });
      }

      res.status(200).json({
        success: true,
        data: { user: result.recordset[0] }
      });

    } catch (error) {
      console.error('Get current user error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to get user information',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }
}

module.exports = new AuthController();