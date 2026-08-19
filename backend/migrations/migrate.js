const fs = require('fs');
const path = require('path');
const pool = require('../src/config/database');
const logger = require('../src/utils/logger');

const migrationsDir = path.join(__dirname, 'sql');

const getMigrations = () => {
  return fs.readdirSync(migrationsDir)
    .filter(file => file.endsWith('.sql'))
    .sort();
};

const createMigrationsTable = async () => {
  const query = `
    CREATE TABLE IF NOT EXISTS migrations (
      id SERIAL PRIMARY KEY,
      name VARCHAR(255) UNIQUE NOT NULL,
      executed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `;
  await pool.query(query);
};

const getExecutedMigrations = async () => {
  const result = await pool.query('SELECT name FROM migrations');
  return result.rows.map(row => row.name);
};

const runMigration = async (filename) => {
  const filepath = path.join(migrationsDir, filename);
  const sql = fs.readFileSync(filepath, 'utf8');

  try {
    await pool.query(sql);
    await pool.query('INSERT INTO migrations (name) VALUES ($1)', [filename]);
    logger.info(`Migration executed: ${filename}`);
    return true;
  } catch (error) {
    logger.error(`Migration failed: ${filename}`, error);
    throw error;
  }
};

const up = async () => {
  try {
    await createMigrationsTable();
    const migrations = getMigrations();
    const executed = await getExecutedMigrations();

    for (const migration of migrations) {
      if (!executed.includes(migration)) {
        await runMigration(migration);
      }
    }

    logger.info('All migrations completed');
    process.exit(0);
  } catch (error) {
    logger.error('Migration error:', error);
    process.exit(1);
  }
};

const down = async () => {
  logger.warn('Rollback functionality not yet implemented');
  process.exit(0);
};

const reset = async () => {
  try {
    logger.warn('Resetting database...');
    
    // Drop all tables in correct order
    const tables = [
      'audit_logs',
      'organization_restrictions',
      'notifications',
      'tags',
      'tagged_records',
      'evidence_chain_of_custody',
      'evidence',
      'intelligence_versions',
      'intelligence_reports',
      'case_notes',
      'case_timeline',
      'case_investigators',
      'cases',
      'public_tips',
      'map_markers',
      'map_marker_categories',
      'uc_operations',
      'uc_aliases',
      'ci_files',
      'ci_contact_history',
      'person_relationships',
      'person_organization_affiliations',
      'organization_members',
      'organization_ranks',
      'organizations',
      'people',
      'trainee_competencies',
      'personnel_performance',
      'personnel',
      'users',
      'migrations'
    ];

    for (const table of tables) {
      await pool.query(`DROP TABLE IF EXISTS ${table} CASCADE`);
      logger.info(`Dropped table: ${table}`);
    }

    logger.info('Database reset complete');
    process.exit(0);
  } catch (error) {
    logger.error('Reset error:', error);
    process.exit(1);
  }
};

const command = process.argv[2];

if (command === 'up') {
  up();
} else if (command === 'down') {
  down();
} else if (command === 'reset') {
  reset();
} else {
  logger.info('Usage: node migrate.js [up|down|reset]');
  process.exit(0);
}
