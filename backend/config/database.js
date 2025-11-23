const { Pool } = require('pg');
const fs = require('fs').promises;
const path = require('path');
const { logger } = require('../utils/logger');
const bcrypt = require('bcryptjs');

const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 5432,
  database: process.env.DB_NAME || 'hotel_management',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || '',
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000,
});

// Test connection
pool.on('connect', () => {
  logger.info('Database connected');
});

pool.on('error', (err) => {
  logger.error('Unexpected database error:', err);
});

// Initialize database schema
async function initializeDatabase() {
  try {
    // Read and execute schema file
    const schemaPath = path.join(__dirname, '../database/schema.sql');
    const schema = await fs.readFile(schemaPath, 'utf8');
    
    await pool.query(schema);
    logger.info('Database schema created/verified');

    // Create default super admin if not exists
    await createDefaultSuperAdmin();
    
    return true;
  } catch (error) {
    logger.error('Database initialization error:', error);
    throw error;
  }
}

async function createDefaultSuperAdmin() {
  try {
    const email = process.env.SUPER_ADMIN_EMAIL || 'admin@hotel.local';
    const password = process.env.SUPER_ADMIN_PASSWORD || 'ChangeThisPassword123!';
    
    // Check if super admin exists
    const checkResult = await pool.query(
      'SELECT id FROM users WHERE email = $1 AND role = $2',
      [email, 'super_admin']
    );

    if (checkResult.rows.length === 0) {
      const hashedPassword = await bcrypt.hash(password, parseInt(process.env.BCRYPT_ROUNDS || 12));
      
      await pool.query(
        `INSERT INTO users (email, password_hash, full_name, role, is_active, created_at)
         VALUES ($1, $2, $3, $4, $5, NOW())
         ON CONFLICT DO NOTHING`,
        [email, hashedPassword, 'Super Administrator', 'super_admin', true]
      );
      
      logger.info(`Default super admin created: ${email}`);
      logger.warn(`Default password: ${password} - Please change this immediately!`);
    }
  } catch (error) {
    logger.error('Error creating default super admin:', error);
  }
}

module.exports = {
  pool,
  initializeDatabase,
  query: (text, params) => pool.query(text, params)
};

