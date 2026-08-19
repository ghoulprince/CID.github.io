const express = require('express');
const { v4: uuidv4 } = require('uuid');
const pool = require('../config/database');
const { authenticate, optionalAuth } = require('../middleware/auth');
const logger = require('../utils/logger');

const router = express.Router();

// Get all public tips
router.get('/', authenticate, async (req, res, next) => {
  try {
    const { status, page = 1, limit = 20, search } = req.query;
    const offset = (page - 1) * limit;

    let query = 'SELECT * FROM public_tips WHERE 1=1';
    const params = [];
    let paramCount = 1;

    if (status) {
      query += ` AND status = $${paramCount}`;
      params.push(status);
      paramCount++;
    }

    if (search) {
      query += ` AND tip_text ILIKE $${paramCount}`;
      params.push(`%${search}%`);
      paramCount++;
    }

    const countResult = await pool.query(
      `SELECT COUNT(*) as total FROM public_tips WHERE 1=1`,
      []
    );

    query += ` ORDER BY submitted_date DESC LIMIT $${paramCount} OFFSET $${paramCount + 1}`;
    params.push(limit, offset);

    const result = await pool.query(query, params);

    res.json({
      tips: result.rows,
      total: parseInt(countResult.rows[0].total),
      page: parseInt(page),
      limit: parseInt(limit)
    });
  } catch (error) {
    next(error);
  }
});

// Get tip by ID
router.get('/:id', authenticate, async (req, res, next) => {
  try {
    const { id } = req.params;

    const result = await pool.query(
      `SELECT pt.*, u.username as reviewed_by_username FROM public_tips pt
       LEFT JOIN users u ON pt.reviewed_by = u.id
       WHERE pt.id = $1`,
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'Tip not found'
      });
    }

    res.json(result.rows[0]);
  } catch (error) {
    next(error);
  }
});

// Submit public tip (public or authenticated)
router.post('/', optionalAuth, async (req, res, next) => {
  try {
    const { tip_text, location, submitter_name, submitter_contact, confidential = false } = req.body;

    if (!tip_text) {
      return res.status(400).json({
        error: 'Bad Request',
        message: 'tip_text is required'
      });
    }

    const result = await pool.query(
      `INSERT INTO public_tips (id, tip_text, location, submitter_name, submitter_contact, confidential)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [uuidv4(), tip_text, location || null, submitter_name || 'Anonymous', submitter_contact || null, confidential]
    );

    logger.info(`Public tip submitted: ${result.rows[0].id}`);

    res.status(201).json({
      id: result.rows[0].id,
      message: 'Thank you for your tip. Reference number: ' + result.rows[0].id
    });
  } catch (error) {
    next(error);
  }
});

// Assign tip to investigator
router.patch('/:id/assign', authenticate, async (req, res, next) => {
  try {
    const { id } = req.params;
    const { assigned_to } = req.body;

    if (!assigned_to) {
      return res.status(400).json({
        error: 'Bad Request',
        message: 'assigned_to is required'
      });
    }

    const result = await pool.query(
      'UPDATE public_tips SET assigned_to = $1, status = $2 WHERE id = $3 RETURNING *',
      [assigned_to, 'assigned', id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'Tip not found'
      });
    }

    logger.info(`Tip assigned by ${req.user.username}`);

    res.json(result.rows[0]);
  } catch (error) {
    next(error);
  }
});

// Mark tip as reviewed
router.patch('/:id/review', authenticate, async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status, converted_to_case_id } = req.body;

    const result = await pool.query(
      'UPDATE public_tips SET reviewed_by = $1, status = $2, converted_to_case_id = $3 WHERE id = $4 RETURNING *',
      [req.userId, status || 'reviewed', converted_to_case_id || null, id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'Tip not found'
      });
    }

    logger.info(`Tip reviewed by ${req.user.username}`);

    res.json(result.rows[0]);
  } catch (error) {
    next(error);
  }
});

module.exports = router;
