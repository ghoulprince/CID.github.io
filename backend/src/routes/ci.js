const express = require('express');
const { v4: uuidv4 } = require('uuid');
const pool = require('../config/database');
const { authenticate, authorize, authorizeMinimumLevel } = require('../middleware/auth');
const logger = require('../utils/logger');
const { ROLES } = require('../config/constants');
const permissions = require('../utils/permissions');

const router = express.Router();

// Get all CI files (CID 01/02 only)
router.get('/', authenticate, authorize([ROLES.CID_01, ROLES.CID_02]), async (req, res, next) => {
  try {
    const { status, handler_id, page = 1, limit = 20, search } = req.query;
    const offset = (page - 1) * limit;

    let query = 'SELECT * FROM ci_files WHERE 1=1';
    const params = [];
    let paramCount = 1;

    if (status) {
      query += ` AND status = $${paramCount}`;
      params.push(status);
      paramCount++;
    }

    if (handler_id) {
      query += ` AND handler_id = $${paramCount}`;
      params.push(handler_id);
      paramCount++;
    }

    if (search) {
      query += ` AND ci_number ILIKE $${paramCount}`;
      params.push(`%${search}%`);
      paramCount++;
    }

    const countResult = await pool.query(
      `SELECT COUNT(*) as total FROM ci_files WHERE 1=1`,
      []
    );

    query += ` ORDER BY created_at DESC LIMIT $${paramCount} OFFSET $${paramCount + 1}`;
    params.push(limit, offset);

    const result = await pool.query(query, params);

    res.json({
      ciFiles: result.rows,
      total: parseInt(countResult.rows[0].total),
      page: parseInt(page),
      limit: parseInt(limit)
    });
  } catch (error) {
    next(error);
  }
});

// Get CI file by ID
router.get('/:id', authenticate, authorize([ROLES.CID_01, ROLES.CID_02]), async (req, res, next) => {
  try {
    const { id } = req.params;

    const result = await pool.query('SELECT * FROM ci_files WHERE id = $1', [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'CI file not found'
      });
    }

    // Get contact history
    const contactHistory = await pool.query(
      'SELECT * FROM ci_contact_history WHERE ci_file_id = $1 ORDER BY contact_date DESC',
      [id]
    );

    res.json({
      ciFile: result.rows[0],
      contactHistory: contactHistory.rows
    });
  } catch (error) {
    next(error);
  }
});

// Create CI file
router.post('/', authenticate, authorize([ROLES.CID_01, ROLES.CID_02]), async (req, res, next) => {
  try {
    const { ci_number, reliability_rating, risk_assessment, notes } = req.body;

    if (!ci_number) {
      return res.status(400).json({
        error: 'Bad Request',
        message: 'ci_number is required'
      });
    }

    const result = await pool.query(
      `INSERT INTO ci_files (id, ci_number, handler_id, reliability_rating, risk_assessment, notes)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [uuidv4(), ci_number, req.userId, reliability_rating || null, risk_assessment || null, notes || null]
    );

    await pool.query(
      'INSERT INTO audit_logs (user_id, event_type, description, record_type, record_id) VALUES ($1, $2, $3, $4, $5)',
      [req.userId, 'record_created', `CI file ${ci_number} created`, 'ci_file', result.rows[0].id]
    );

    logger.info(`CI file ${ci_number} created by ${req.user.username}`);

    res.status(201).json(result.rows[0]);
  } catch (error) {
    if (error.code === '23505') {
      return res.status(409).json({
        error: 'Conflict',
        message: 'CI number already exists'
      });
    }
    next(error);
  }
});

// Log CI contact
router.post('/:id/contact', authenticate, authorize([ROLES.CID_01, ROLES.CID_02]), async (req, res, next) => {
  try {
    const { id } = req.params;
    const { contact_type, duration_minutes, location, intelligence_provided, payment_amount, handler_notes } = req.body;

    if (!contact_type) {
      return res.status(400).json({
        error: 'Bad Request',
        message: 'contact_type is required'
      });
    }

    const result = await pool.query(
      `INSERT INTO ci_contact_history (id, ci_file_id, contact_date, contact_type, duration_minutes, location, intelligence_provided, payment_amount, handler_notes)
       VALUES ($1, $2, NOW(), $3, $4, $5, $6, $7, $8)
       RETURNING *`,
      [uuidv4(), id, contact_type, duration_minutes || null, location || null, intelligence_provided || null, payment_amount || null, handler_notes || null]
    );

    // Update CI file last contact and total payments
    if (payment_amount) {
      await pool.query(
        `UPDATE ci_files SET last_contact_date = NOW(), total_payments = total_payments + $1 WHERE id = $2`,
        [payment_amount, id]
      );
    } else {
      await pool.query(
        'UPDATE ci_files SET last_contact_date = NOW() WHERE id = $1',
        [id]
      );
    }

    logger.info(`CI contact logged by ${req.user.username}`);

    res.status(201).json(result.rows[0]);
  } catch (error) {
    next(error);
  }
});

// Archive CI file
router.patch('/:id/archive', authenticate, authorize([ROLES.CID_01, ROLES.CID_02]), async (req, res, next) => {
  try {
    const { id } = req.params;

    const result = await pool.query(
      'UPDATE ci_files SET status = $1, archived_date = NOW() WHERE id = $2 RETURNING *',
      ['archived', id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'CI file not found'
      });
    }

    logger.info(`CI file archived by ${req.user.username}`);

    res.json(result.rows[0]);
  } catch (error) {
    next(error);
  }
});

module.exports = router;
