const { Pool } = require('pg');
const fs = require('fs').promises;
const path = require('path');
const { logger } = require('../utils/logger');
const bcrypt = require('bcryptjs');

// Support both Supabase connection string and individual parameters
let poolConfig;

if (process.env.DATABASE_URL) {
  // Supabase connection string format
  poolConfig = {
    connectionString: process.env.DATABASE_URL,
    ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false,
    max: 20,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 2000,
  };
} else {
  // Individual connection parameters (for local or custom setup)
  poolConfig = {
    host: process.env.DB_HOST || 'localhost',
    port: process.env.DB_PORT || 5432,
    database: process.env.DB_NAME || 'hotel_management',
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD || '',
    ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : false,
    max: 20,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 2000,
  };
}

const pool = new Pool(poolConfig);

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
    // Test connection first
    await pool.query('SELECT NOW()');
    logger.info('Database connection successful');

    // Read and execute schema file
    const schemaPath = path.join(__dirname, '../database/schema.sql');
    const schema = await fs.readFile(schemaPath, 'utf8');
    
    // Split schema into individual statements and execute them
    // Supabase/PostgreSQL requires statements to be executed separately
    const statements = schema
      .split(';')
      .map(s => s.trim())
      .filter(s => s.length > 0 && !s.startsWith('--'));

    for (const statement of statements) {
      if (statement.length > 0) {
        try {
          await pool.query(statement);
        } catch (err) {
          // Ignore "already exists" errors for tables/extensions
          if (!err.message.includes('already exists') && !err.message.includes('duplicate')) {
            logger.warn(`Schema statement warning: ${err.message}`);
          }
        }
      }
    }
    
    logger.info('Database schema created/verified');

    // Create default super admin if not exists
    await createDefaultSuperAdmin();
    
    return true;
  } catch (error) {
    logger.error('Database initialization error:', error);
    // Don't throw - allow server to start even if schema already exists
    logger.warn('Continuing with existing database schema...');
    return true;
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

