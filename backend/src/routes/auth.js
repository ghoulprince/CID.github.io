const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');
const pool = require('../config/database');
const { authenticate } = require('../middleware/auth');
const logger = require('../utils/logger');
const { ACCOUNT_STATUSES } = require('../config/constants');

const router = express.Router();

// Generate automatic username from name
const generateUsername = async (firstName, lastName) => {
  let baseUsername = `${firstName}${lastName}`;
  let username = baseUsername;
  let counter = 2;

  while (true) {
    const result = await pool.query(
      'SELECT id FROM users WHERE username = $1',
      [username]
    );
    
    if (result.rows.length === 0) {
      return username;
    }
    
    username = `${baseUsername}${counter}`;
    counter++;
  }
};

// Generate temporary password
const generateTempPassword = () => {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%';
  let password = '';
  for (let i = 0; i < 12; i++) {
    password += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return password;
};

// Login
router.post('/login', async (req, res, next) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return res.status(400).json({
        error: 'Bad Request',
        message: 'Username and password are required'
      });
    }

    const result = await pool.query(
      'SELECT * FROM users WHERE username = $1',
      [username]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({
        error: 'Unauthorized',
        message: 'Invalid username or password'
      });
    }

    const user = result.rows[0];

    if (user.account_status !== ACCOUNT_STATUSES.ACTIVE) {
      return res.status(403).json({
        error: 'Forbidden',
        message: `Account is ${user.account_status}`
      });
    }

    const passwordMatch = await bcrypt.compare(password, user.password_hash);

    if (!passwordMatch) {
      return res.status(401).json({
        error: 'Unauthorized',
        message: 'Invalid username or password'
      });
    }

    // Check if password needs to be changed (first login)
    if (user.must_change_password) {
      return res.status(200).json({
        mustChangePassword: true,
        tempToken: jwt.sign(
          { id: user.id, username: user.username },
          process.env.JWT_SECRET,
          { expiresIn: '15m' }
        )
      });
    }

    // Update last login
    await pool.query(
      'UPDATE users SET last_login = NOW() WHERE id = $1',
      [user.id]
    );

    // Log audit event
    await pool.query(
      'INSERT INTO audit_logs (user_id, event_type, description) VALUES ($1, $2, $3)',
      [user.id, 'login', `User ${user.username} logged in`]
    );

    const token = jwt.sign(
      {
        id: user.id,
        username: user.username,
        role: user.role,
        email: user.email
      },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRY || '7d' }
    );

    logger.info(`User ${username} logged in successfully`);

    res.json({
      token,
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        role: user.role,
        first_name: user.first_name,
        last_name: user.last_name
      }
    });
  } catch (error) {
    next(error);
  }
});

// Change Password (First Login)
router.post('/change-password', async (req, res, next) => {
  try {
    const { tempToken, newPassword, confirmPassword } = req.body;

    if (!tempToken || !newPassword || !confirmPassword) {
      return res.status(400).json({
        error: 'Bad Request',
        message: 'All fields are required'
      });
    }

    if (newPassword !== confirmPassword) {
      return res.status(400).json({
        error: 'Bad Request',
        message: 'Passwords do not match'
      });
    }

    if (newPassword.length < 8) {
      return res.status(400).json({
        error: 'Bad Request',
        message: 'Password must be at least 8 characters'
      });
    }

    const decoded = jwt.verify(tempToken, process.env.JWT_SECRET);
    const hashedPassword = await bcrypt.hash(newPassword, parseInt(process.env.BCRYPT_ROUNDS));

    await pool.query(
      'UPDATE users SET password_hash = $1, must_change_password = false WHERE id = $2',
      [hashedPassword, decoded.id]
    );

    logger.info(`User ${decoded.username} changed password on first login`);

    res.json({
      message: 'Password changed successfully. Please log in with your new password.'
    });
  } catch (error) {
    if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({
        error: 'Unauthorized',
        message: 'Invalid token'
      });
    }
    next(error);
  }
});

// Logout
router.post('/logout', authenticate, async (req, res, next) => {
  try {
    await pool.query(
      'INSERT INTO audit_logs (user_id, event_type, description) VALUES ($1, $2, $3)',
      [req.userId, 'logout', `User logged out`]
    );

    logger.info(`User ${req.user.username} logged out`);

    res.json({
      message: 'Logged out successfully'
    });
  } catch (error) {
    next(error);
  }
});

// Verify Token
router.get('/verify', authenticate, (req, res) => {
  res.json({
    valid: true,
    user: req.user
  });
});

// Password Reset (CID 01/02 only)
router.post('/reset-password', authenticate, async (req, res, next) => {
  try {
    const { userId } = req.body;
    const { ROLES } = require('../config/constants');

    if (![ROLES.CID_01, ROLES.CID_02].includes(req.userRole)) {
      return res.status(403).json({
        error: 'Forbidden',
        message: 'Only CID 01/02 can reset passwords'
      });
    }

    const tempPassword = generateTempPassword();
    const hashedPassword = await bcrypt.hash(tempPassword, parseInt(process.env.BCRYPT_ROUNDS));

    const result = await pool.query(
      'UPDATE users SET password_hash = $1, must_change_password = true WHERE id = $2 RETURNING *',
      [hashedPassword, userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'User not found'
      });
    }

    logger.info(`Password reset for user ${result.rows[0].username} by ${req.user.username}`);

    res.json({
      message: 'Password reset successfully',
      username: result.rows[0].username,
      temporaryPassword: tempPassword
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
