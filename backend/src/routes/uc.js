const express = require('express');
const { v4: uuidv4 } = require('uuid');
const pool = require('../config/database');
const { authenticate, authorize, authorizeMinimumLevel } = require('../middleware/auth');
const logger = require('../utils/logger');
const { ROLES } = require('../config/constants');

const router = express.Router();

// Get all UC operations
router.get('/', authenticate, async (req, res, next) => {
  try {
    const { status, page = 1, limit = 20, search } = req.query;
    const offset = (page - 1) * limit;

    let query = 'SELECT * FROM uc_operations WHERE 1=1';
    const params = [];
    let paramCount = 1;

    if (status) {
      query += ` AND status = $${paramCount}`;
      params.push(status);
      paramCount++;
    }

    if (search) {
      query += ` AND (operation_number ILIKE $${paramCount} OR title ILIKE $${paramCount})`;
      params.push(`%${search}%`, `%${search}%`);
      paramCount += 2;
    }

    const countResult = await pool.query(
      `SELECT COUNT(*) as total FROM uc_operations WHERE 1=1`,
      []
    );

    query += ` ORDER BY created_at DESC LIMIT $${paramCount} OFFSET $${paramCount + 1}`;
    params.push(limit, offset);

    const result = await pool.query(query, params);

    res.json({
      operations: result.rows,
      total: parseInt(countResult.rows[0].total),
      page: parseInt(page),
      limit: parseInt(limit)
    });
  } catch (error) {
    next(error);
  }
});

// Get UC operation by ID
router.get('/:id', authenticate, async (req, res, next) => {
  try {
    const { id } = req.params;

    const result = await pool.query('SELECT * FROM uc_operations WHERE id = $1', [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'UC operation not found'
      });
    }

    // Get aliases used in operation
    const aliases = await pool.query(
      'SELECT * FROM uc_aliases WHERE $1 = ANY(related_operations)',
      [id]
    );

    res.json({
      operation: result.rows[0],
      aliases: aliases.rows
    });
  } catch (error) {
    next(error);
  }
});

// Create UC operation (CID 01/02 only)
router.post('/', authenticate, authorize([ROLES.CID_01, ROLES.CID_02]), async (req, res, next) => {
  try {
    const { operation_number, title, description, lead_investigator_id, target_organization, target_person, start_date } = req.body;

    if (!operation_number || !title || !lead_investigator_id) {
      return res.status(400).json({
        error: 'Bad Request',
        message: 'operation_number, title, and lead_investigator_id are required'
      });
    }

    const result = await pool.query(
      `INSERT INTO uc_operations (id, operation_number, title, description, lead_investigator_id, target_organization, target_person, start_date, authorized_by, authorization_date)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, NOW())
       RETURNING *`,
      [uuidv4(), operation_number, title, description || null, lead_investigator_id, target_organization || null, target_person || null, start_date || null, req.userId]
    );

    await pool.query(
      'INSERT INTO audit_logs (user_id, event_type, description, record_type, record_id) VALUES ($1, $2, $3, $4, $5)',
      [req.userId, 'record_created', `UC operation ${operation_number} created`, 'uc_operation', result.rows[0].id]
    );

    logger.info(`UC operation ${operation_number} created by ${req.user.username}`);

    res.status(201).json(result.rows[0]);
  } catch (error) {
    if (error.code === '23505') {
      return res.status(409).json({
        error: 'Conflict',
        message: 'Operation number already exists'
      });
    }
    next(error);
  }
});

// Update UC operation
router.put('/:id', authenticate, authorize([ROLES.CID_01, ROLES.CID_02]), async (req, res, next) => {
  try {
    const { id } = req.params;
    const { title, description, status, end_date, operational_notes, compromise_details } = req.body;

    const updates = [];
    const values = [];
    let paramCount = 1;

    if (title) {
      updates.push(`title = $${paramCount}`);
      values.push(title);
      paramCount++;
    }

    if (description !== undefined) {
      updates.push(`description = $${paramCount}`);
      values.push(description);
      paramCount++;
    }

    if (status) {
      updates.push(`status = $${paramCount}`);
      values.push(status);
      paramCount++;
    }

    if (end_date) {
      updates.push(`end_date = $${paramCount}`);
      values.push(end_date);
      paramCount++;
    }

    if (operational_notes) {
      updates.push(`operational_notes = $${paramCount}`);
      values.push(operational_notes);
      paramCount++;
    }

    if (compromise_details) {
      updates.push(`compromise_details = $${paramCount}`);
      values.push(compromise_details);
      paramCount++;
    }

    if (updates.length === 0) {
      return res.status(400).json({
        error: 'Bad Request',
        message: 'No fields to update'
      });
    }

    values.push(id);
    updates.push('updated_at = NOW()');

    const result = await pool.query(
      `UPDATE uc_operations SET ${updates.join(', ')} WHERE id = $${paramCount} RETURNING *`,
      values
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'UC operation not found'
      });
    }

    await pool.query(
      'INSERT INTO audit_logs (user_id, event_type, description, record_type, record_id) VALUES ($1, $2, $3, $4, $5)',
      [req.userId, 'record_updated', `UC operation updated`, 'uc_operation', id]
    );

    res.json(result.rows[0]);
  } catch (error) {
    next(error);
  }
});

module.exports = router;
