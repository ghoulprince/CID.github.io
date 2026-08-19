const express = require('express');
const { v4: uuidv4 } = require('uuid');
const pool = require('../config/database');
const { authenticate, authorize, authorizeMinimumLevel } = require('../middleware/auth');
const logger = require('../utils/logger');
const { ROLES } = require('../config/constants');

const router = express.Router();

// Get all evidence
router.get('/', authenticate, async (req, res, next) => {
  try {
    const { status, case_id, page = 1, limit = 20, search } = req.query;
    const offset = (page - 1) * limit;

    let query = 'SELECT * FROM evidence WHERE 1=1';
    const params = [];
    let paramCount = 1;

    if (status) {
      query += ` AND status = $${paramCount}`;
      params.push(status);
      paramCount++;
    }

    if (case_id) {
      query += ` AND case_id = $${paramCount}`;
      params.push(case_id);
      paramCount++;
    }

    if (search) {
      query += ` AND (evidence_number ILIKE $${paramCount} OR description ILIKE $${paramCount})`;
      params.push(`%${search}%`, `%${search}%`);
      paramCount += 2;
    }

    const countResult = await pool.query(
      `SELECT COUNT(*) as total FROM evidence WHERE 1=1`,
      []
    );

    query += ` ORDER BY collected_date DESC LIMIT $${paramCount} OFFSET $${paramCount + 1}`;
    params.push(limit, offset);

    const result = await pool.query(query, params);

    res.json({
      evidence: result.rows,
      total: parseInt(countResult.rows[0].total),
      page: parseInt(page),
      limit: parseInt(limit)
    });
  } catch (error) {
    next(error);
  }
});

// Get evidence by ID
router.get('/:id', authenticate, async (req, res, next) => {
  try {
    const { id } = req.params;

    const result = await pool.query('SELECT * FROM evidence WHERE id = $1', [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'Evidence not found'
      });
    }

    // Get chain of custody
    const chainOfCustody = await pool.query(
      `SELECT ecc.*, uf.username as transferred_from_username, ut.username as transferred_to_username
       FROM evidence_chain_of_custody ecc
       LEFT JOIN users uf ON ecc.transferred_from = uf.id
       LEFT JOIN users ut ON ecc.transferred_to = ut.id
       WHERE ecc.evidence_id = $1
       ORDER BY ecc.transfer_date DESC`,
      [id]
    );

    res.json({
      evidence: result.rows[0],
      chainOfCustody: chainOfCustody.rows
    });
  } catch (error) {
    next(error);
  }
});

// Create evidence
router.post('/', authenticate, authorizeMinimumLevel(ROLES.MEMBER), async (req, res, next) => {
  try {
    const { evidence_number, description, case_id, location, classification = 'cid_internal' } = req.body;

    if (!evidence_number || !description) {
      return res.status(400).json({
        error: 'Bad Request',
        message: 'evidence_number and description are required'
      });
    }

    const result = await pool.query(
      `INSERT INTO evidence (id, evidence_number, description, case_id, location, classification, collected_date, collected_by)
       VALUES ($1, $2, $3, $4, $5, $6, NOW(), $7)
       RETURNING *`,
      [uuidv4(), evidence_number, description, case_id || null, location || null, classification, req.userId]
    );

    await pool.query(
      'INSERT INTO audit_logs (user_id, event_type, description, record_type, record_id) VALUES ($1, $2, $3, $4, $5)',
      [req.userId, 'record_created', `Evidence ${evidence_number} created`, 'evidence', result.rows[0].id]
    );

    logger.info(`Evidence ${evidence_number} created by ${req.user.username}`);

    res.status(201).json(result.rows[0]);
  } catch (error) {
    if (error.code === '23505') {
      return res.status(409).json({
        error: 'Conflict',
        message: 'Evidence number already exists'
      });
    }
    next(error);
  }
});

// Update evidence status
router.patch('/:id/status', authenticate, authorizeMinimumLevel(ROLES.MEMBER), async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!status) {
      return res.status(400).json({
        error: 'Bad Request',
        message: 'status is required'
      });
    }

    const result = await pool.query(
      'UPDATE evidence SET status = $1, updated_at = NOW() WHERE id = $2 RETURNING *',
      [status, id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'Evidence not found'
      });
    }

    await pool.query(
      'INSERT INTO audit_logs (user_id, event_type, description, record_type, record_id) VALUES ($1, $2, $3, $4, $5)',
      [req.userId, 'record_updated', `Evidence status updated to ${status}`, 'evidence', id]
    );

    res.json(result.rows[0]);
  } catch (error) {
    next(error);
  }
});

// Transfer evidence (chain of custody)
router.post('/:id/transfer', authenticate, async (req, res, next) => {
  try {
    const { id } = req.params;
    const { transferred_to, reason, location } = req.body;

    if (!transferred_to) {
      return res.status(400).json({
        error: 'Bad Request',
        message: 'transferred_to is required'
      });
    }

    const result = await pool.query(
      `INSERT INTO evidence_chain_of_custody (id, evidence_id, transferred_from, transferred_to, transfer_date, reason, location)
       VALUES ($1, $2, $3, $4, NOW(), $5, $6)
       RETURNING *`,
      [uuidv4(), id, req.userId, transferred_to, reason || null, location || null]
    );

    await pool.query(
      'INSERT INTO audit_logs (user_id, event_type, description, record_type, record_id) VALUES ($1, $2, $3, $4, $5)',
      [req.userId, 'evidence_transferred', `Evidence transferred`, 'evidence', id]
    );

    logger.info(`Evidence transferred by ${req.user.username}`);

    res.status(201).json(result.rows[0]);
  } catch (error) {
    next(error);
  }
});

module.exports = router;
