const express = require('express');
const pool = require('../config/database');
const { authenticate } = require('../middleware/auth');
const logger = require('../utils/logger');

const router = express.Router();

// Global search across records
router.get('/', authenticate, async (req, res, next) => {
  try {
    const { query, type, limit = 10 } = req.query;

    if (!query || query.length < 2) {
      return res.status(400).json({
        error: 'Bad Request',
        message: 'Query must be at least 2 characters'
      });
    }

    const searchTerm = `%${query}%`;
    const results = {
      people: [],
      organizations: [],
      cases: [],
      intelligence: []
    };

    // Search people
    if (!type || type === 'people') {
      const peopleResult = await pool.query(
        `SELECT id, full_name, threat_level, priority FROM people 
         WHERE full_name ILIKE $1 OR aliases ILIKE $1 
         LIMIT $2`,
        [searchTerm, parseInt(limit)]
      );
      results.people = peopleResult.rows;
    }

    // Search organizations
    if (!type || type === 'organizations') {
      const orgResult = await pool.query(
        `SELECT id, name, type, threat_level, priority FROM organizations 
         WHERE name ILIKE $1 OR description ILIKE $1 
         LIMIT $2`,
        [searchTerm, parseInt(limit)]
      );
      results.organizations = orgResult.rows;
    }

    // Search cases
    if (!type || type === 'cases') {
      const casesResult = await pool.query(
        `SELECT id, case_number, title, status, division FROM cases 
         WHERE case_number ILIKE $1 OR title ILIKE $1 
         LIMIT $2`,
        [searchTerm, parseInt(limit)]
      );
      results.cases = casesResult.rows;
    }

    // Search intelligence reports
    if (!type || type === 'intelligence') {
      const intelResult = await pool.query(
        `SELECT id, title, classification, status FROM intelligence_reports 
         WHERE title ILIKE $1 OR description ILIKE $1 
         LIMIT $2`,
        [searchTerm, parseInt(limit)]
      );
      results.intelligence = intelResult.rows;
    }

    res.json({
      query,
      results
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
