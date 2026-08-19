const express = require('express');
const { v4: uuidv4 } = require('uuid');
const pool = require('../config/database');
const { authenticate, authorize, authorizeMinimumLevel } = require('../middleware/auth');
const logger = require('../utils/logger');
const { ROLES, CASE_STATUSES, CASE_DIVISIONS } = require('../config/constants');
const permissions = require('../utils/permissions');

const router = express.Router();

// Get all cases (with filtering)
router.get('/', authenticate, async (req, res, next) => {
  try {
    const { status, division, page = 1, limit = 20, search } = req.query;
    const offset = (page - 1) * limit;

    let query = `
      SELECT c.id, c.case_number, c.division, c.case_type, c.title, c.description, c.status, 
             c.priority, c.created_at, c.closed_at,
             u.username as created_by,
             p.user_id as lead_investigator_user_id
      FROM cases c
      LEFT JOIN users u ON c.created_by = u.id
      LEFT JOIN personnel p ON c.lead_investigator_id = p.id
      WHERE 1=1
    `;
    const params = [];
    let paramCount = 1;

    if (status) {
      query += ` AND c.status = $${paramCount}`;
      params.push(status);
      paramCount++;
    }

    if (division) {
      query += ` AND c.division = $${paramCount}`;
      params.push(division);
      paramCount++;
    }

    if (search) {
      query += ` AND (c.case_number ILIKE $${paramCount} OR c.title ILIKE $${paramCount})`;
      params.push(`%${search}%`, `%${search}%`);
      paramCount += 2;
    }

    const countQuery = `SELECT COUNT(*) as total FROM (${query}) as subquery`;
    const countResult = await pool.query(countQuery, params);

    query += ` ORDER BY c.created_at DESC LIMIT $${paramCount} OFFSET $${paramCount + 1}`;
    params.push(limit, offset);

    const result = await pool.query(query, params);

    res.json({
      cases: result.rows,
      total: parseInt(countResult.rows[0].total),
      page: parseInt(page),
      limit: parseInt(limit)
    });
  } catch (error) {
    next(error);
  }
});

// Get case by ID
router.get('/:id', authenticate, async (req, res, next) => {
  try {
    const { id } = req.params;

    const result = await pool.query(
      `SELECT c.*, u.username as created_by FROM cases c
       LEFT JOIN users u ON c.created_by = u.id
       WHERE c.id = $1`,
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'Case not found'
      });
    }

    res.json(result.rows[0]);
  } catch (error) {
    next(error);
  }
});

// Create case (Member or higher)
router.post('/', authenticate, authorizeMinimumLevel(ROLES.MEMBER), async (req, res, next) => {
  try {
    if (!permissions.canManageCases(req.userRole)) {
      return res.status(403).json({
        error: 'Forbidden',
        message: 'You cannot create cases'
      });
    }

    const { case_type, title, description, division, priority = 'normal' } = req.body;

    if (!case_type || !title || !division) {
      return res.status(400).json({
        error: 'Bad Request',
        message: 'case_type, title, and division are required'
      });
    }

    const caseId = uuidv4();
    const caseNumber = `${division.toUpperCase()}-${new Date().getFullYear()}-${Math.floor(Math.random() * 10000).toString().padStart(4, '0')}`;

    const result = await pool.query(
      `INSERT INTO cases (id, case_number, division, case_type, title, description, status, priority, created_by)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       RETURNING *`,
      [caseId, caseNumber, division, case_type, title, description || null, 'active', priority, req.userId]
    );

    await pool.query(
      'INSERT INTO audit_logs (user_id, event_type, description, record_type, record_id) VALUES ($1, $2, $3, $4, $5)',
      [req.userId, 'record_created', `Case ${caseNumber} created`, 'case', caseId]
    );

    logger.info(`Case ${caseNumber} created by ${req.user.username}`);

    res.status(201).json(result.rows[0]);
  } catch (error) {
    next(error);
  }
});

// Update case
router.put('/:id', authenticate, authorizeMinimumLevel(ROLES.MEMBER), async (req, res, next) => {
  try {
    const { id } = req.params;
    const { title, description, status, priority, lead_investigator_id } = req.body;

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

    if (priority) {
      updates.push(`priority = $${paramCount}`);
      values.push(priority);
      paramCount++;
    }

    if (lead_investigator_id) {
      updates.push(`lead_investigator_id = $${paramCount}`);
      values.push(lead_investigator_id);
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
      `UPDATE cases SET ${updates.join(', ')} WHERE id = $${paramCount} RETURNING *`,
      values
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'Case not found'
      });
    }

    await pool.query(
      'INSERT INTO audit_logs (user_id, event_type, description, record_type, record_id) VALUES ($1, $2, $3, $4, $5)',
      [req.userId, 'record_updated', `Case ${result.rows[0].case_number} updated`, 'case', id]
    );

    res.json(result.rows[0]);
  } catch (error) {
    next(error);
  }
});

// Add investigator to case
router.post('/:id/investigators', authenticate, authorizeMinimumLevel(ROLES.MEMBER), async (req, res, next) => {
  try {
    const { id } = req.params;
    const { investigator_id, role = 'investigator' } = req.body;

    if (!investigator_id) {
      return res.status(400).json({
        error: 'Bad Request',
        message: 'investigator_id is required'
      });
    }

    const result = await pool.query(
      `INSERT INTO case_investigators (id, case_id, investigator_id, role)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [uuidv4(), id, investigator_id, role]
    );

    logger.info(`Investigator added to case by ${req.user.username}`);

    res.status(201).json(result.rows[0]);
  } catch (error) {
    next(error);
  }
});

// Add note to case
router.post('/:id/notes', authenticate, async (req, res, next) => {
  try {
    const { id } = req.params;
    const { note_text, classification = 'cid_internal' } = req.body;

    if (!note_text) {
      return res.status(400).json({
        error: 'Bad Request',
        message: 'note_text is required'
      });
    }

    const result = await pool.query(
      `INSERT INTO case_notes (id, case_id, note_text, classification, author_id)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [uuidv4(), id, note_text, classification, req.userId]
    );

    await pool.query(
      'INSERT INTO audit_logs (user_id, event_type, description, record_type, record_id) VALUES ($1, $2, $3, $4, $5)',
      [req.userId, 'record_created', `Note added to case`, 'case_note', result.rows[0].id]
    );

    logger.info(`Note added to case by ${req.user.username}`);

    res.status(201).json(result.rows[0]);
  } catch (error) {
    next(error);
  }
});

// Get case notes
router.get('/:id/notes', authenticate, async (req, res, next) => {
  try {
    const { id } = req.params;

    const result = await pool.query(
      `SELECT cn.*, u.username as author FROM case_notes cn
       LEFT JOIN users u ON cn.author_id = u.id
       WHERE cn.case_id = $1
       ORDER BY cn.created_at DESC`,
      [id]
    );

    res.json({
      notes: result.rows,
      total: result.rows.length
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
