const express = require('express');
const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');
const pool = require('../config/database');
const { authenticate, authorize, authorizeMinimumLevel } = require('../middleware/auth');
const logger = require('../utils/logger');
const { ROLES, ACCOUNT_STATUSES, PERMISSION_LEVELS } = require('../config/constants');

const router = express.Router();

// Generate username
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

// Get current user
router.get('/me', authenticate, async (req, res, next) => {
  try {
    const result = await pool.query(
      'SELECT id, username, email, role, first_name, last_name, account_status, last_login, last_activity FROM users WHERE id = $1',
      [req.userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'User not found'
      });
    }

    res.json(result.rows[0]);
  } catch (error) {
    next(error);
  }
});

// Get all users (CID 01/02 only)
router.get('/', authenticate, authorize([ROLES.CID_01, ROLES.CID_02]), async (req, res, next) => {
  try {
    const { status, role, search, page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;

    let query = 'SELECT id, username, email, role, first_name, last_name, account_status, last_login, last_activity FROM users WHERE 1=1';
    const params = [];
    let paramCount = 1;

    if (status) {
      query += ` AND account_status = $${paramCount}`;
      params.push(status);
      paramCount++;
    }

    if (role) {
      query += ` AND role = $${paramCount}`;
      params.push(role);
      paramCount++;
    }

    if (search) {
      query += ` AND (username ILIKE $${paramCount} OR email ILIKE $${paramCount} OR first_name ILIKE $${paramCount} OR last_name ILIKE $${paramCount})`;
      params.push(`%${search}%`);
      paramCount++;
    }

    const countResult = await pool.query(
      `SELECT COUNT(*) as total FROM users WHERE 1=1${status ? ` AND account_status = $${paramCount - params.length + 1}` : ''}${role ? ` AND role = $${paramCount - params.length + (status ? 2 : 1)}` : ''}${search ? ` AND (username ILIKE $${paramCount}` : ''}`,
      params.slice(0, params.length)
    );

    query += ` ORDER BY created_at DESC LIMIT $${paramCount} OFFSET $${paramCount + 1}`;
    params.push(limit, offset);

    const result = await pool.query(query, params);

    res.json({
      users: result.rows,
      total: parseInt(countResult.rows[0]?.total || 0),
      page: parseInt(page),
      limit: parseInt(limit),
      totalPages: Math.ceil(parseInt(countResult.rows[0]?.total || 0) / limit)
    });
  } catch (error) {
    next(error);
  }
});

// Get user by ID (CID 01/02 only)
router.get('/:id', authenticate, authorize([ROLES.CID_01, ROLES.CID_02]), async (req, res, next) => {
  try {
    const { id } = req.params;

    const result = await pool.query(
      'SELECT id, username, email, role, first_name, last_name, account_status, badge_number, last_login, last_activity, created_at FROM users WHERE id = $1',
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'User not found'
      });
    }

    res.json(result.rows[0]);
  } catch (error) {
    next(error);
  }
});

// Create user (CID 01/02 only)
router.post('/', authenticate, authorize([ROLES.CID_01, ROLES.CID_02]), async (req, res, next) => {
  try {
    const { first_name, last_name, email, role, badge_number } = req.body;

    if (!first_name || !last_name || !email || !role) {
      return res.status(400).json({
        error: 'Bad Request',
        message: 'First name, last name, email, and role are required'
      });
    }

    const username = await generateUsername(first_name, last_name);
    const tempPassword = generateTempPassword();
    const hashedPassword = await bcrypt.hash(tempPassword, parseInt(process.env.BCRYPT_ROUNDS));

    const result = await pool.query(
      `INSERT INTO users (id, username, email, password_hash, role, first_name, last_name, badge_number, account_status, must_change_password, created_by) 
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, true, $10)
       RETURNING id, username, email, role, first_name, last_name, badge_number, account_status`,
      [uuidv4(), username, email, hashedPassword, role, first_name, last_name, badge_number || null, ACCOUNT_STATUSES.PENDING, req.userId]
    );

    logger.info(`User ${username} created by ${req.user.username}`);

    await pool.query(
      'INSERT INTO audit_logs (user_id, event_type, description) VALUES ($1, $2, $3)',
      [req.userId, 'account_created', `Account created for ${username}`]
    );

    res.status(201).json({
      ...result.rows[0],
      temporaryPassword: tempPassword,
      message: 'User account created. Share the temporary password with the user.'
    });
  } catch (error) {
    if (error.code === '23505') {
      return res.status(409).json({
        error: 'Conflict',
        message: 'Email already exists'
      });
    }
    next(error);
  }
});

// Update user (CID 01/02 only)
router.put('/:id', authenticate, authorize([ROLES.CID_01, ROLES.CID_02]), async (req, res, next) => {
  try {
    const { id } = req.params;
    const { email, role, first_name, last_name, badge_number } = req.body;

    const updates = [];
    const values = [];
    let paramCount = 1;

    if (email) {
      updates.push(`email = $${paramCount}`);
      values.push(email);
      paramCount++;
    }

    if (role) {
      updates.push(`role = $${paramCount}`);
      values.push(role);
      paramCount++;
    }

    if (first_name) {
      updates.push(`first_name = $${paramCount}`);
      values.push(first_name);
      paramCount++;
    }

    if (last_name) {
      updates.push(`last_name = $${paramCount}`);
      values.push(last_name);
      paramCount++;
    }

    if (badge_number !== undefined) {
      updates.push(`badge_number = $${paramCount}`);
      values.push(badge_number);
      paramCount++;
    }

    if (updates.length === 0) {
      return res.status(400).json({
        error: 'Bad Request',
        message: 'No fields to update'
      });
    }

    values.push(id);

    const result = await pool.query(
      `UPDATE users SET ${updates.join(', ')}, updated_at = NOW() WHERE id = $${paramCount} RETURNING id, username, email, role, first_name, last_name, badge_number, account_status`,
      values
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'User not found'
      });
    }

    logger.info(`User ${result.rows[0].username} updated by ${req.user.username}`);

    await pool.query(
      'INSERT INTO audit_logs (user_id, event_type, description) VALUES ($1, $2, $3)',
      [req.userId, 'account_updated', `Account updated for ${result.rows[0].username}`]
    );

    res.json(result.rows[0]);
  } catch (error) {
    next(error);
  }
});

// Change user status (CID 01/02 only)
router.patch('/:id/status', authenticate, authorize([ROLES.CID_01, ROLES.CID_02]), async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!Object.values(ACCOUNT_STATUSES).includes(status)) {
      return res.status(400).json({
        error: 'Bad Request',
        message: 'Invalid status'
      });
    }

    const result = await pool.query(
      'UPDATE users SET account_status = $1, updated_at = NOW() WHERE id = $2 RETURNING id, username, account_status',
      [status, id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'User not found'
      });
    }

    logger.info(`User ${result.rows[0].username} status changed to ${status} by ${req.user.username}`);

    await pool.query(
      'INSERT INTO audit_logs (user_id, event_type, description) VALUES ($1, $2, $3)',
      [req.userId, 'account_disabled', `Account status changed to ${status} for ${result.rows[0].username}`]
    );

    res.json(result.rows[0]);
  } catch (error) {
    next(error);
  }
});

// Force logout user (CID 01/02 only)
router.post('/:id/force-logout', authenticate, authorize([ROLES.CID_01, ROLES.CID_02]), async (req, res, next) => {
  try {
    const { id } = req.params;

    const result = await pool.query(
      'UPDATE users SET last_activity = NULL WHERE id = $1 RETURNING id, username',
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'User not found'
      });
    }

    logger.info(`User ${result.rows[0].username} force logged out by ${req.user.username}`);

    await pool.query(
      'INSERT INTO audit_logs (user_id, event_type, description) VALUES ($1, $2, $3)',
      [req.userId, 'force_logout', `User ${result.rows[0].username} was force logged out`]
    );

    res.json({
      message: 'User force logged out',
      user: result.rows[0]
    });
  } catch (error) {
    next(error);
  }
});

// Get logged in users (CID 01/02 only)
router.get('/active/sessions', authenticate, authorize([ROLES.CID_01, ROLES.CID_02]), async (req, res, next) => {
  try {
    const result = await pool.query(
      `SELECT id, username, email, role, first_name, last_name, last_login, last_activity 
       FROM users 
       WHERE last_activity > NOW() - INTERVAL '30 minutes' 
       ORDER BY last_activity DESC`
    );

    res.json({
      activeSessions: result.rows,
      total: result.rows.length
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
