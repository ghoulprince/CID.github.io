const express = require('express');
const { v4: uuidv4 } = require('uuid');
const pool = require('../config/database');
const { authenticate, authorize } = require('../middleware/auth');
const logger = require('../utils/logger');
const { ROLES } = require('../config/constants');

const router = express.Router();

// Get all tags
router.get('/', authenticate, async (req, res, next) => {
  try {
    const result = await pool.query(
      'SELECT * FROM tags WHERE is_active = true ORDER BY tag_name ASC'
    );

    res.json({
      tags: result.rows,
      total: result.rows.length
    });
  } catch (error) {
    next(error);
  }
});

// Create tag (CID 01/02 only)
router.post('/', authenticate, authorize([ROLES.CID_01, ROLES.CID_02]), async (req, res, next) => {
  try {
    const { tag_name, description, color } = req.body;

    if (!tag_name) {
      return res.status(400).json({
        error: 'Bad Request',
        message: 'tag_name is required'
      });
    }

    const result = await pool.query(
      `INSERT INTO tags (id, tag_name, description, color, created_by)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [uuidv4(), tag_name, description || null, color || null, req.userId]
    );

    logger.info(`Tag ${tag_name} created by ${req.user.username}`);

    res.status(201).json(result.rows[0]);
  } catch (error) {
    if (error.code === '23505') {
      return res.status(409).json({
        error: 'Conflict',
        message: 'Tag already exists'
      });
    }
    next(error);
  }
});

// Add tag to record
router.post('/record/tag', authenticate, async (req, res, next) => {
  try {
    const { tag_id, record_type, record_id } = req.body;

    if (!tag_id || !record_type || !record_id) {
      return res.status(400).json({
        error: 'Bad Request',
        message: 'tag_id, record_type, and record_id are required'
      });
    }

    const result = await pool.query(
      `INSERT INTO tagged_records (id, tag_id, record_type, record_id)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [uuidv4(), tag_id, record_type, record_id]
    );

    logger.info(`Tag added to record by ${req.user.username}`);

    res.status(201).json(result.rows[0]);
  } catch (error) {
    if (error.code === '23505') {
      return res.status(409).json({
        error: 'Conflict',
        message: 'Record already tagged with this tag'
      });
    }
    next(error);
  }
});

// Get tags for record
router.get('/:record_type/:record_id', authenticate, async (req, res, next) => {
  try {
    const { record_type, record_id } = req.params;

    const result = await pool.query(
      `SELECT t.* FROM tags t
       INNER JOIN tagged_records tr ON t.id = tr.tag_id
       WHERE tr.record_type = $1 AND tr.record_id = $2`,
      [record_type, record_id]
    );

    res.json({
      tags: result.rows,
      total: result.rows.length
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
