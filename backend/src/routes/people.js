const express = require('express');
const { v4: uuidv4 } = require('uuid');
const pool = require('../config/database');
const { authenticate, authorize, authorizeMinimumLevel } = require('../middleware/auth');
const logger = require('../utils/logger');
const { ROLES } = require('../config/constants');

const router = express.Router();

// Get all people
router.get('/', authenticate, async (req, res, next) => {
  try {
    const { threat_level, status, page = 1, limit = 20, search } = req.query;
    const offset = (page - 1) * limit;

    let query = 'SELECT * FROM people WHERE 1=1';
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
      query += ` AND (full_name ILIKE $${paramCount} OR aliases ILIKE $${paramCount})`;
      params.push(`%${search}%`, `%${search}%`);
      paramCount += 2;
    }

    const countQuery = `SELECT COUNT(*) as total FROM people WHERE 1=1${threat_level ? ` AND threat_level = $1` : ''}${status ? ` AND status = $${threat_level ? 2 : 1}` : ''}`;
    const countResult = await pool.query(countQuery, params.slice(0, paramCount - 1));

    query += ` ORDER BY full_name ASC LIMIT $${paramCount} OFFSET $${paramCount + 1}`;
    params.push(limit, offset);

    const result = await pool.query(query, params);

    res.json({
      people: result.rows,
      total: parseInt(countResult.rows[0].total),
      page: parseInt(page),
      limit: parseInt(limit)
    });
  } catch (error) {
    next(error);
  }
});

// Get person by ID
router.get('/:id', authenticate, async (req, res, next) => {
  try {
    const { id } = req.params;

    const result = await pool.query('SELECT * FROM people WHERE id = $1', [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'Person not found'
      });
    }

    // Get affiliations
    const affiliations = await pool.query(
      `SELECT poa.*, o.name as organization_name FROM person_organization_affiliations poa
       LEFT JOIN organizations o ON poa.organization_id = o.id
       WHERE poa.person_id = $1`,
      [id]
    );

    // Get relationships
    const relationships = await pool.query(
      `SELECT pr.*, p.full_name FROM person_relationships pr
       LEFT JOIN people p ON (CASE WHEN pr.person_a_id = $1 THEN pr.person_b_id ELSE pr.person_a_id END) = p.id
       WHERE pr.person_a_id = $1 OR pr.person_b_id = $1`,
      [id]
    );

    res.json({
      person: result.rows[0],
      affiliations: affiliations.rows,
      relationships: relationships.rows
    });
  } catch (error) {
    next(error);
  }
});

// Create person (Member or higher)
router.post('/', authenticate, authorizeMinimumLevel(ROLES.MEMBER), async (req, res, next) => {
  try {
    const { full_name, date_of_birth, phone_number, address, threat_level = 'low', priority = 'normal' } = req.body;

    if (!full_name) {
      return res.status(400).json({
        error: 'Bad Request',
        message: 'full_name is required'
      });
    }

    const result = await pool.query(
      `INSERT INTO people (id, full_name, date_of_birth, phone_number, address, threat_level, priority)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [uuidv4(), full_name, date_of_birth || null, phone_number || null, address || null, threat_level, priority]
    );

    await pool.query(
      'INSERT INTO audit_logs (user_id, event_type, description, record_type, record_id) VALUES ($1, $2, $3, $4, $5)',
      [req.userId, 'record_created', `Person ${full_name} created`, 'person', result.rows[0].id]
    );

    logger.info(`Person ${full_name} created by ${req.user.username}`);

    res.status(201).json(result.rows[0]);
  } catch (error) {
    next(error);
  }
});

// Update person
router.put('/:id', authenticate, authorizeMinimumLevel(ROLES.MEMBER), async (req, res, next) => {
  try {
    const { id } = req.params;
    const { full_name, aliases, threat_level, priority, status, investigator_notes } = req.body;

    const updates = [];
    const values = [];
    let paramCount = 1;

    if (full_name) {
      updates.push(`full_name = $${paramCount}`);
      values.push(full_name);
      paramCount++;
    }

    if (aliases) {
      updates.push(`aliases = $${paramCount}`);
      values.push(aliases);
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

    if (investigator_notes) {
      updates.push(`investigator_notes = $${paramCount}`);
      values.push(investigator_notes);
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
      `UPDATE people SET ${updates.join(', ')} WHERE id = $${paramCount} RETURNING *`,
      values
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'Person not found'
      });
    }

    await pool.query(
      'INSERT INTO audit_logs (user_id, event_type, description, record_type, record_id) VALUES ($1, $2, $3, $4, $5)',
      [req.userId, 'record_updated', `Person ${result.rows[0].full_name} updated`, 'person', id]
    );

    res.json(result.rows[0]);
  } catch (error) {
    next(error);
  }
});

// Add relationship
router.post('/:id/relationships', authenticate, async (req, res, next) => {
  try {
    const { id } = req.params;
    const { person_b_id, relationship_type } = req.body;

    if (!person_b_id || !relationship_type) {
      return res.status(400).json({
        error: 'Bad Request',
        message: 'person_b_id and relationship_type are required'
      });
    }

    const result = await pool.query(
      `INSERT INTO person_relationships (id, person_a_id, person_b_id, relationship_type)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [uuidv4(), id, person_b_id, relationship_type]
    );

    logger.info(`Relationship created by ${req.user.username}`);

    res.status(201).json(result.rows[0]);
  } catch (error) {
    next(error);
  }
});

module.exports = router;
