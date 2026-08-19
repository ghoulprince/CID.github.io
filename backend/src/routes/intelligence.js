const express = require('express');
const { v4: uuidv4 } = require('uuid');
const pool = require('../config/database');
const { authenticate, authorize } = require('../middleware/auth');
const permissions = require('../utils/permissions');
const logger = require('../utils/logger');
const { ROLES, CLASSIFICATION_LEVELS } = require('../config/constants');

const router = express.Router();

// Get intelligence reports
router.get('/', authenticate, async (req, res, next) => {
  try {
    const { status, classification, page = 1, limit = 20, search } = req.query;
    const offset = (page - 1) * limit;

    let query = 'SELECT * FROM intelligence_reports WHERE 1=1';
    const params = [];
    let paramCount = 1;

    if (status) {
      query += ` AND status = $${paramCount}`;
      params.push(status);
      paramCount++;
    }

    if (classification) {
      query += ` AND classification = $${paramCount}`;
      params.push(classification);
      paramCount++;
    }

    if (search) {
      query += ` AND (title ILIKE $${paramCount} OR description ILIKE $${paramCount})`;
      params.push(`%${search}%`, `%${search}%`);
      paramCount += 2;
    }

    // Filter by permission
    const filteredQuery = query.split('WHERE')[0] + 'WHERE ' + query.split('WHERE')[1] + `
      AND (classification = 'unclassified' OR $${paramCount} = true)`;
    params.push(permissions.canAccessClassification(req.userRole, CLASSIFICATION_LEVELS.HIGHLY_CONFIDENTIAL));
    paramCount++;

    query = filteredQuery;

    const countResult = await pool.query(
      `SELECT COUNT(*) as total FROM intelligence_reports WHERE 1=1`,
      params.slice(0, params.length - 1)
    );

    query += ` ORDER BY created_at DESC LIMIT $${paramCount} OFFSET $${paramCount + 1}`;
    params.push(limit, offset);

    const result = await pool.query(query, params);

    res.json({
      reports: result.rows,
      total: parseInt(countResult.rows[0].total),
      page: parseInt(page),
      limit: parseInt(limit)
    });
  } catch (error) {
    next(error);
  }
});

// Get report by ID
router.get('/:id', authenticate, async (req, res, next) => {
  try {
    const { id } = req.params;

    const result = await pool.query('SELECT * FROM intelligence_reports WHERE id = $1', [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'Intelligence report not found'
      });
    }

    const report = result.rows[0];

    // Check access
    if (!permissions.canAccessClassification(req.userRole, report.classification)) {
      return res.status(403).json({
        error: 'Forbidden',
        message: 'You do not have permission to access this intelligence report'
      });
    }

    // Get versions
    const versions = await pool.query(
      'SELECT * FROM intelligence_versions WHERE report_id = $1 ORDER BY version_number DESC',
      [id]
    );

    res.json({
      report,
      versions: versions.rows
    });
  } catch (error) {
    next(error);
  }
});

// Create intelligence report
router.post('/', authenticate, async (req, res, next) => {
  try {
    const { title, description, classification = 'cid_internal', report_type } = req.body;

    if (!title || !description) {
      return res.status(400).json({
        error: 'Bad Request',
        message: 'title and description are required'
      });
    }

    const reportId = uuidv4();
    const requiresApproval = permissions.requiresApproval(classification);

    const result = await pool.query(
      `INSERT INTO intelligence_reports (id, title, description, classification, status, report_type, created_by)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [reportId, title, description, classification, requiresApproval ? 'pending_review' : 'approved', report_type || null, req.userId]
    );

    // Create initial version
    await pool.query(
      `INSERT INTO intelligence_versions (id, report_id, version_number, content, author_id)
       VALUES ($1, $2, $3, $4, $5)`,
      [uuidv4(), reportId, 1, description, req.userId]
    );

    await pool.query(
      'INSERT INTO audit_logs (user_id, event_type, description, record_type, record_id) VALUES ($1, $2, $3, $4, $5)',
      [req.userId, 'record_created', `Intelligence report ${title} created`, 'intelligence', reportId]
    );

    logger.info(`Intelligence report ${title} created by ${req.user.username}`);

    res.status(201).json(result.rows[0]);
  } catch (error) {
    next(error);
  }
});

// Approve intelligence report (CID 01/02 only)
router.post('/:id/approve', authenticate, authorize([ROLES.CID_01, ROLES.CID_02]), async (req, res, next) => {
  try {
    const { id } = req.params;
    const { approval_notes } = req.body;

    const result = await pool.query(
      `UPDATE intelligence_reports SET status = 'approved', approved_by = $1, approval_notes = $2, published_at = NOW()
       WHERE id = $3
       RETURNING *`,
      [req.userId, approval_notes || null, id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'Intelligence report not found'
      });
    }

    logger.info(`Intelligence report approved by ${req.user.username}`);

    res.json(result.rows[0]);
  } catch (error) {
    next(error);
  }
});

// Reject intelligence report
router.post('/:id/reject', authenticate, authorize([ROLES.CID_01, ROLES.CID_02]), async (req, res, next) => {
  try {
    const { id } = req.params;
    const { approval_notes } = req.body;

    const result = await pool.query(
      `UPDATE intelligence_reports SET status = 'rejected', approved_by = $1, approval_notes = $2
       WHERE id = $3
       RETURNING *`,
      [req.userId, approval_notes || null, id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'Intelligence report not found'
      });
    }

    logger.info(`Intelligence report rejected by ${req.user.username}`);

    res.json(result.rows[0]);
  } catch (error) {
    next(error);
  }
});

module.exports = router;
