const pool = require('../src/config/database');
const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');
const logger = require('../src/utils/logger');
const { ROLES, ACCOUNT_STATUSES, CASE_STATUSES, CASE_DIVISIONS, CID_CASE_TYPES, GTF_CASE_TYPES } = require('../src/config/constants');

const seedDatabase = async () => {
  try {
    logger.info('Starting database seed...');

    // Create admin user
    const adminId = uuidv4();
    const adminPassword = await bcrypt.hash('ChangeMe123!', 10);
    
    await pool.query(
      `INSERT INTO users (id, username, email, password_hash, role, first_name, last_name, account_status, must_change_password)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
      [adminId, 'Admin01', 'admin@lspd-cid.local', adminPassword, ROLES.CID_02, 'Admin', 'User', ACCOUNT_STATUSES.ACTIVE, false]
    );
    logger.info('Admin user created');

    // Create CID 01 user
    const cid01Id = uuidv4();
    const cid01Password = await bcrypt.hash('ChangeMe123!', 10);
    
    await pool.query(
      `INSERT INTO users (id, username, email, password_hash, role, first_name, last_name, badge_number, account_status, must_change_password)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
      [cid01Id, 'CID01Officer', 'cid01@lspd-cid.local', cid01Password, ROLES.CID_01, 'John', 'Detective', '1001', ACCOUNT_STATUSES.ACTIVE, false]
    );
    logger.info('CID 01 user created');

    // Create sample personnel
    const personnel1Id = uuidv4();
    await pool.query(
      `INSERT INTO personnel (id, user_id, badge_callsign, rank, position, cid_join_date)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [personnel1Id, cid01Id, 'CID-1001', 'Detective', 'detective', new Date('2023-01-15')]
    );

    // Create sample organizations
    const org1Id = uuidv4();
    const org2Id = uuidv4();

    await pool.query(
      `INSERT INTO organizations (id, name, type, status, threat_level, description)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [org1Id, 'Los Santos Families', 'Gang', 'active', 'high', 'Major gang organization controlling South LS territory']
    );

    await pool.query(
      `INSERT INTO organizations (id, name, type, status, threat_level, description)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [org2Id, 'Ballas Gang', 'Gang', 'active', 'critical', 'Highly organized gang with multiple operations']
    );

    logger.info('Sample organizations created');

    // Create sample people
    const person1Id = uuidv4();
    const person2Id = uuidv4();

    await pool.query(
      `INSERT INTO people (id, full_name, aliases, threat_level, priority, status, investigator_notes)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [person1Id, 'Carlos Lopez', 'CL, C-Dog', 'high', 'high', 'active', 'Known drug trafficker and gang affiliate']
    );

    await pool.query(
      `INSERT INTO people (id, full_name, aliases, threat_level, priority, status)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [person2Id, 'Marcus Williams', 'M-Dogg, M-Block', 'critical', 'critical', 'active']
    );

    logger.info('Sample people created');

    // Create sample case
    const caseId = uuidv4();
    const caseNumber = `CID-2026-0001`;

    await pool.query(
      `INSERT INTO cases (id, case_number, division, case_type, title, description, status, lead_investigator_id, created_by)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
      [caseId, caseNumber, CASE_DIVISIONS.CID, CID_CASE_TYPES.CRIMINAL_INVESTIGATION, 'Sample Investigation', 'This is a sample case for testing', CASE_STATUSES.ACTIVE, personnel1Id, adminId]
    );

    logger.info('Sample case created');

    // Create map marker categories
    const markerCatId = uuidv4();
    await pool.query(
      `INSERT INTO map_marker_categories (id, category_name, is_standard, description, color, icon_name)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [markerCatId, 'Gang Territory', true, 'Known gang control territory', '#FF0000', 'territory']
    );

    logger.info('Map marker category created');

    // Create sample tip
    await pool.query(
      `INSERT INTO public_tips (id, tip_text, status, submitted_date, submitter_name)
       VALUES ($1, $2, $3, $4, $5)`,
      [uuidv4(), 'Suspicious activity observed at warehouse on Grove Street', 'new', new Date(), 'Anonymous']
    );

    logger.info('Sample tip created');

    // Create sample intelligence report
    await pool.query(
      `INSERT INTO intelligence_reports (id, title, description, classification, status, created_by)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [uuidv4(), 'Gang Activity Report', 'Recent intelligence on gang movements and affiliations', 'confidential', 'approved', adminId]
    );

    logger.info('Sample intelligence report created');

    logger.info('Database seed completed successfully');
    process.exit(0);
  } catch (error) {
    logger.error('Seed error:', error);
    process.exit(1);
  }
};

seedDatabase();
