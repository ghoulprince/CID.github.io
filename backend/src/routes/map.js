const express = require('express');
const { v4: uuidv4 } = require('uuid');
const pool = require('../config/database');
const { authenticate, authorizeMinimumLevel } = require('../middleware/auth');
const logger = require('../utils/logger');
const { ROLES } = require('../config/constants');
const permissions = require('../utils/permissions');

const router = express.Router();

// Get all map markers
router.get('/', authenticate, async (req, res, next) => {
  try {
    const { category_id, status, page = 1, limit = 100 } = req.query;
    const offset = (page - 1) * limit;

    let query = `
      SELECT m.*, c.category_name, c.color, c.icon_name FROM map_markers m
      LEFT JOIN map_marker_categories c ON m.category_id = c.id
      WHERE 1=1
    `;
    const params = [];
    let paramCount = 1;

    if (category_id) {
      query += ` AND m.category_id = $${paramCount}`;
      params.push(category_id);
      paramCount++;
    }

    if (status) {
      query += ` AND m.status = $${paramCount}`;
      params.push(status);
      paramCount++;
    }

    const countResult = await pool.query(
      `SELECT COUNT(*) as total FROM map_markers WHERE 1=1`,
      []
    );

    query += ` ORDER BY m.created_at DESC LIMIT $${paramCount} OFFSET $${paramCount + 1}`;
    params.push(limit, offset);

    const result = await pool.query(query, params);

    res.json({
      markers: result.rows,
      total: parseInt(countResult.rows[0].total),
      page: parseInt(page),
      limit: parseInt(limit)
    });
  } catch (error) {
    next(error);
  }
});

// Get marker by ID
router.get('/:id', authenticate, async (req, res, next) => {
  try {
    const { id } = req.params;

    const result = await pool.query(
      `SELECT m.*, c.category_name FROM map_markers m
       LEFT JOIN map_marker_categories c ON m.category_id = c.id
       WHERE m.id = $1`,
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'Marker not found'
      });
    }

    res.json(result.rows[0]);
  } catch (error) {
    next(error);
  }
});

// Create map marker
router.post('/', authenticate, authorizeMinimumLevel(ROLES.MEMBER), async (req, res, next) => {
  try {
    const { category_id, latitude, longitude, title, description, classification = 'cid_internal', related_organization, related_person, related_case } = req.body;

    if (!category_id || latitude === undefined || longitude === undefined || !title) {
      return res.status(400).json({
        error: 'Bad Request',
        message: 'category_id, latitude, longitude, and title are required'
      });
    }

    const result = await pool.query(
      `INSERT INTO map_markers (id, category_id, latitude, longitude, title, description, classification, related_organization, related_person, related_case, submitted_by, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
       RETURNING *`,
      [uuidv4(), category_id, latitude, longitude, title, description || null, classification, related_organization || null, related_person || null, related_case || null, req.userId, 'pending']
    );

    await pool.query(
      'INSERT INTO audit_logs (user_id, event_type, description, record_type, record_id) VALUES ($1, $2, $3, $4, $5)',
      [req.userId, 'record_created', `Map marker created: ${title}`, 'map_marker', result.rows[0].id]
    );

    logger.info(`Map marker ${title} created by ${req.user.username}`);

    res.status(201).json(result.rows[0]);
  } catch (error) {
    next(error);
  }
});

// Approve map marker
router.patch('/:id/approve', authenticate, async (req, res, next) => {
  try {
    const { id } = req.params;

    const result = await pool.query(
      'UPDATE map_markers SET status = $1, approved_by = $2 WHERE id = $3 RETURNING *',
      ['active', req.userId, id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'Marker not found'
      });
    }

    logger.info(`Map marker approved by ${req.user.username}`);

    res.json(result.rows[0]);
  } catch (error) {
    next(error);
  }
});

// Get marker categories
router.get('/categories/list', authenticate, async (req, res, next) => {
  try {
    const result = await pool.query('SELECT * FROM map_marker_categories WHERE 1=1 ORDER BY category_name ASC');

    res.json({
      categories: result.rows
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
