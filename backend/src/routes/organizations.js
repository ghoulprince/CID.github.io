const express = require('express');
const { v4: uuidv4 } = require('uuid');
const pool = require('../config/database');
const { authenticate, authorizeMinimumLevel } = require('../middleware/auth');
const logger = require('../utils/logger');
const { ROLES } = require('../config/constants');

const router = express.Router();

// Get all organizations
router.get('/', authenticate, async (req, res, next) => {
  try {
    const { threat_level, status, page = 1, limit = 20, search } = req.query;
    const offset = (page - 1) * limit;

    let query = 'SELECT * FROM organizations WHERE 1=1';
    const params = [];
    let paramCount = 1;

    if (threat_level) {
      query += ` AND threat_level = $${paramCount}`;
      params.push(threat_level);
      paramCount++;
    }

    if (status) {
      query += ` AND status = $${paramCount}`;
      params.push(status);
      paramCount++;
    }

    if (search) {
      query += ` AND name ILIKE $${paramCount}`;
      params.push(`%${search}%`);
      paramCount++;
    }

    const countResult = await pool.query(
      `SELECT COUNT(*) as total FROM organizations WHERE 1=1${threat_level ? ` AND threat_level = $1` : ''}${status ? ` AND status = $${threat_level ? 2 : 1}` : ''}`,
      params.slice(0, paramCount - 1)
    );

    query += ` ORDER BY name ASC LIMIT $${paramCount} OFFSET $${paramCount + 1}`;
    params.push(limit, offset);

    const result = await pool.query(query, params);

    res.json({
      organizations: result.rows,
      total: parseInt(countResult.rows[0].total),
      page: parseInt(page),
      limit: parseInt(limit)
    });
  } catch (error) {
    next(error);
  }
});

// Get organization by ID
router.get('/:id', authenticate, async (req, res, next) => {
  try {
    const { id } = req.params;

    const result = await pool.query('SELECT * FROM organizations WHERE id = $1', [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'Organization not found'
      });
    }

    // Get members
    const members = await pool.query(
      `SELECT om.*, p.full_name FROM organization_members om
       LEFT JOIN people p ON om.person_id = p.id
       WHERE om.organization_id = $1`,
      [id]
    );

    res.json({
      organization: result.rows[0],
      members: members.rows,
      memberCount: members.rows.length
    });
  } catch (error) {
    next(error);
  }
});

// Create organization
router.post('/', authenticate, authorizeMinimumLevel(ROLES.MEMBER), async (req, res, next) => {
  try {
    const { name, type, threat_level = 'low', priority = 'normal', description } = req.body;

    if (!name) {
      return res.status(400).json({
        error: 'Bad Request',
        message: 'name is required'
      });
    }

    const result = await pool.query(
      `INSERT INTO organizations (id, name, type, threat_level, priority, description)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [uuidv4(), name, type || null, threat_level, priority, description || null]
    );

    await pool.query(
      'INSERT INTO audit_logs (user_id, event_type, description, record_type, record_id) VALUES ($1, $2, $3, $4, $5)',
      [req.userId, 'record_created', `Organization ${name} created`, 'organization', result.rows[0].id]
    );

    logger.info(`Organization ${name} created by ${req.user.username}`);

    res.status(201).json(result.rows[0]);
  } catch (error) {
    next(error);
  }
});

// Update organization
router.put('/:id', authenticate, authorizeMinimumLevel(ROLES.MEMBER), async (req, res, next) => {
  try {
    const { id } = req.params;
    const { name, type, threat_level, priority, status, description } = req.body;

    const updates = [];
    const values = [];
    let paramCount = 1;

    if (name) {
      updates.push(`name = $${paramCount}`);
      values.push(name);
      paramCount++;
    }

    if (type) {
      updates.push(`type = $${paramCount}`);
      values.push(type);
      paramCount++;
    }

    if (threat_level) {
      updates.push(`threat_level = $${paramCount}`);
      values.push(threat_level);
      paramCount++;
    }

    if (priority) {
      updates.push(`priority = $${paramCount}`);
      values.push(priority);
      paramCount++;
    }

    if (status) {
      updates.push(`status = $${paramCount}`);
      values.push(status);
      paramCount++;
    }

    if (description) {
      updates.push(`description = $${paramCount}`);
      values.push(description);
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
      `UPDATE organizations SET ${updates.join(', ')} WHERE id = $${paramCount} RETURNING *`,
      values
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'Organization not found'
      });
    }

    await pool.query(
      'INSERT INTO audit_logs (user_id, event_type, description, record_type, record_id) VALUES ($1, $2, $3, $4, $5)',
      [req.userId, 'record_updated', `Organization ${result.rows[0].name} updated`, 'organization', id]
    );

    res.json(result.rows[0]);
  } catch (error) {
    next(error);
  }
});

// Add member to organization
router.post('/:id/members', authenticate, async (req, res, next) => {
  try {
    const { id } = req.params;
    const { person_id, status = 'active_member' } = req.body;

    if (!person_id) {
      return res.status(400).json({
        error: 'Bad Request',
        message: 'person_id is required'
      });
    }

    const result = await pool.query(
      `INSERT INTO organization_members (id, organization_id, person_id, status, join_date)
       VALUES ($1, $2, $3, $4, NOW())
       RETURNING *`,
      [uuidv4(), id, person_id, status]
    );

    logger.info(`Member added to organization by ${req.user.username}`);

    res.status(201).json(result.rows[0]);
  } catch (error) {
    next(error);
  }
});

module.exports = router;
