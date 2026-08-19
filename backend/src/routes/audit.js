const express = require('express');
const pool = require('../config/database');
const { authenticate, authorize } = require('../middleware/auth');
const logger = require('../utils/logger');
const { ROLES } = require('../config/constants');
const permissions = require('../utils/permissions');

const router = express.Router();

// Get audit logs (CID 01/02 only)
router.get('/', authenticate, authorize([ROLES.CID_01, ROLES.CID_02]), async (req, res, next) => {
  try {
    const { user_id, event_type, record_type, page = 1, limit = 50, start_date, end_date } = req.query;
    const offset = (page - 1) * limit;

    let query = 'SELECT * FROM audit_logs WHERE 1=1';
    const params = [];
    let paramCount = 1;

    if (user_id) {
      query += ` AND user_id = $${paramCount}`;
      params.push(user_id);
      paramCount++;
    }

    if (event_type) {
      query += ` AND event_type = $${paramCount}`;
      params.push(event_type);
      paramCount++;
    }

    if (record_type) {
      query += ` AND record_type = $${paramCount}`;
      params.push(record_type);
      paramCount++;
    }

    if (start_date) {
      query += ` AND created_at >= $${paramCount}`;
      params.push(start_date);
      paramCount++;
    }

    if (end_date) {
      query += ` AND created_at <= $${paramCount}`;
      params.push(end_date);
      paramCount++;
    }

    const countResult = await pool.query(
      `SELECT COUNT(*) as total FROM audit_logs WHERE 1=1`,
      []
    );

    query += ` ORDER BY created_at DESC LIMIT $${paramCount} OFFSET $${paramCount + 1}`;
    params.push(limit, offset);

    const result = await pool.query(query, params);

    res.json({
      logs: result.rows,
      total: parseInt(countResult.rows[0].total),
      page: parseInt(page),
      limit: parseInt(limit)
    });
  } catch (error) {
    next(error);
  }
});

// Get user activity summary
router.get('/user/:user_id/summary', authenticate, authorize([ROLES.CID_01, ROLES.CID_02]), async (req, res, next) => {
  try {
    const { user_id } = req.params;
    const { days = 30 } = req.query;

    const result = await pool.query(
      `SELECT 
        event_type, 
        COUNT(*) as count
       FROM audit_logs 
       WHERE user_id = $1 AND created_at >= NOW() - INTERVAL '${days} days'
       GROUP BY event_type
       ORDER BY count DESC`,
      [user_id]
    );

    res.json({
      userId: user_id,
      days: parseInt(days),
      summary: result.rows
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
