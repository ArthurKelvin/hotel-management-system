const express = require('express');
const { body, validationResult } = require('express-validator');
const { pool } = require('../config/database');
const { authenticate, requireSuperAdmin } = require('../middleware/auth');
const { createAuditLog } = require('../utils/auditLogger');
const { logger } = require('../utils/logger');
const bcrypt = require('bcryptjs');

const router = express.Router();

// All routes require super admin
router.use(authenticate);
router.use(requireSuperAdmin);

// System Health Dashboard
router.get('/health', async (req, res) => {
  try {
    // Database health
    const dbCheck = await pool.query('SELECT NOW() as timestamp, version() as version');
    
    // Storage usage (approximate)
    const storageResult = await pool.query(`
      SELECT 
        pg_database.datname,
        pg_size_pretty(pg_database_size(pg_database.datname)) AS size
      FROM pg_database
      WHERE datname = current_database()
    `);

    // User count by role
    const userStats = await pool.query(`
      SELECT role, COUNT(*) as count 
      FROM users 
      WHERE is_active = true 
      GROUP BY role
    `);

    // Recent errors from logs (last 24 hours)
    const recentErrors = await pool.query(`
      SELECT COUNT(*) as count 
      FROM audit_logs 
      WHERE action LIKE '%error%' 
      AND created_at > NOW() - INTERVAL '24 hours'
    `);

    res.json({
      database: {
        status: 'connected',
        timestamp: dbCheck.rows[0].timestamp,
        version: dbCheck.rows[0].version.split(' ')[0] + ' ' + dbCheck.rows[0].version.split(' ')[1]
      },
      storage: {
        database: storageResult.rows[0]?.size || 'N/A'
      },
      users: userStats.rows,
      errors: {
        last24Hours: parseInt(recentErrors.rows[0]?.count || 0)
      },
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    logger.error('Health check error:', error);
    res.status(500).json({ error: 'Health check failed' });
  }
});

// User Management
router.get('/users', async (req, res) => {
  try {
    const { page = 1, limit = 50, role, search } = req.query;
    const offset = (page - 1) * limit;

    let query = 'SELECT id, email, full_name, role, is_active, last_login, created_at FROM users WHERE 1=1';
    const params = [];
    let paramCount = 0;

    if (role) {
      paramCount++;
      query += ` AND role = $${paramCount}`;
      params.push(role);
    }

    if (search) {
      paramCount++;
      query += ` AND (email ILIKE $${paramCount} OR full_name ILIKE $${paramCount})`;
      params.push(`%${search}%`);
    }

    query += ` ORDER BY created_at DESC LIMIT $${paramCount + 1} OFFSET $${paramCount + 2}`;
    params.push(limit, offset);

    const result = await pool.query(query, params);
    const countResult = await pool.query('SELECT COUNT(*) FROM users');

    res.json({
      users: result.rows,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: parseInt(countResult.rows[0].count)
      }
    });
  } catch (error) {
    logger.error('Get users error:', error);
    res.status(500).json({ error: 'Failed to get users' });
  }
});

// Create User
router.post('/users', [
  body('email').isEmail().normalizeEmail(),
  body('password').isLength({ min: 8 }),
  body('fullName').notEmpty(),
  body('role').isIn(['super_admin', 'hotel_manager', 'receptionist', 'housekeeping', 'accountant', 'custom'])
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { email, password, fullName, role, isActive = true } = req.body;

    // Check if user exists
    const existing = await pool.query('SELECT id FROM users WHERE email = $1', [email]);
    if (existing.rows.length > 0) {
      return res.status(409).json({ error: 'User already exists' });
    }

    const hashedPassword = await bcrypt.hash(password, parseInt(process.env.BCRYPT_ROUNDS || 12));

    const result = await pool.query(
      `INSERT INTO users (email, password_hash, full_name, role, is_active)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, email, full_name, role, is_active, created_at`,
      [email, hashedPassword, fullName, role, isActive]
    );

    createAuditLog({
      userId: req.user.id,
      action: 'user_created',
      entityType: 'user',
      entityId: result.rows[0].id,
      newValues: { email, fullName, role },
      ipAddress: req.ip,
      userAgent: req.get('user-agent')
    });

    res.status(201).json({ user: result.rows[0] });
  } catch (error) {
    logger.error('Create user error:', error);
    res.status(500).json({ error: 'Failed to create user' });
  }
});

// Update User
router.put('/users/:id', [
  body('fullName').optional().notEmpty(),
  body('role').optional().isIn(['super_admin', 'hotel_manager', 'receptionist', 'housekeeping', 'accountant', 'custom']),
  body('isActive').optional().isBoolean()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { id } = req.params;
    const { fullName, role, isActive } = req.body;

    // Get old values
    const oldUser = await pool.query('SELECT * FROM users WHERE id = $1', [id]);
    if (oldUser.rows.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    const updates = [];
    const params = [];
    let paramCount = 0;

    if (fullName) {
      paramCount++;
      updates.push(`full_name = $${paramCount}`);
      params.push(fullName);
    }

    if (role) {
      paramCount++;
      updates.push(`role = $${paramCount}`);
      params.push(role);
    }

    if (isActive !== undefined) {
      paramCount++;
      updates.push(`is_active = $${paramCount}`);
      params.push(isActive);
    }

    if (updates.length === 0) {
      return res.status(400).json({ error: 'No fields to update' });
    }

    paramCount++;
    params.push(id);

    await pool.query(
      `UPDATE users SET ${updates.join(', ')}, updated_at = NOW() WHERE id = $${paramCount}`,
      params
    );

    const newUser = await pool.query('SELECT * FROM users WHERE id = $1', [id]);

    createAuditLog({
      userId: req.user.id,
      action: 'user_updated',
      entityType: 'user',
      entityId: id,
      oldValues: oldUser.rows[0],
      newValues: newUser.rows[0],
      ipAddress: req.ip,
      userAgent: req.get('user-agent')
    });

    res.json({ user: newUser.rows[0] });
  } catch (error) {
    logger.error('Update user error:', error);
    res.status(500).json({ error: 'Failed to update user' });
  }
});

// Hotel Branches Management
router.get('/branches', async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT * FROM hotel_branches ORDER BY created_at DESC'
    );
    res.json({ branches: result.rows });
  } catch (error) {
    logger.error('Get branches error:', error);
    res.status(500).json({ error: 'Failed to get branches' });
  }
});

router.post('/branches', [
  body('name').notEmpty(),
  body('currency').optional().isLength({ min: 3, max: 3 }),
  body('taxRate').optional().isFloat({ min: 0, max: 100 })
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { name, address, phone, email, timezone, currency, taxRate } = req.body;

    const result = await pool.query(
      `INSERT INTO hotel_branches (name, address, phone, email, timezone, currency, tax_rate)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [name, address, phone, email, timezone || 'UTC', currency || 'USD', taxRate || 0]
    );

    createAuditLog({
      userId: req.user.id,
      action: 'branch_created',
      entityType: 'hotel_branch',
      entityId: result.rows[0].id,
      newValues: result.rows[0],
      ipAddress: req.ip,
      userAgent: req.get('user-agent')
    });

    res.status(201).json({ branch: result.rows[0] });
  } catch (error) {
    logger.error('Create branch error:', error);
    res.status(500).json({ error: 'Failed to create branch' });
  }
});

// System Settings
router.get('/settings', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM system_settings ORDER BY setting_key');
    const settings = {};
    result.rows.forEach(row => {
      settings[row.setting_key] = {
        value: row.setting_value,
        type: row.setting_type,
        description: row.description
      };
    });
    res.json({ settings });
  } catch (error) {
    logger.error('Get settings error:', error);
    res.status(500).json({ error: 'Failed to get settings' });
  }
});

router.post('/settings', [
  body('key').notEmpty(),
  body('value').notEmpty()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { key, value, type = 'string', description } = req.body;

    await pool.query(
      `INSERT INTO system_settings (setting_key, setting_value, setting_type, description, updated_by, updated_at)
       VALUES ($1, $2, $3, $4, $5, NOW())
       ON CONFLICT (setting_key) 
       DO UPDATE SET setting_value = $2, setting_type = $3, description = $4, updated_by = $5, updated_at = NOW()`,
      [key, value, type, description, req.user.id]
    );

    createAuditLog({
      userId: req.user.id,
      action: 'setting_updated',
      entityType: 'system_setting',
      newValues: { key, value },
      ipAddress: req.ip,
      userAgent: req.get('user-agent')
    });

    res.json({ message: 'Setting updated successfully' });
  } catch (error) {
    logger.error('Update setting error:', error);
    res.status(500).json({ error: 'Failed to update setting' });
  }
});

// Audit Logs
router.get('/audit-logs', async (req, res) => {
  try {
    const { page = 1, limit = 100, userId, action, startDate, endDate } = req.query;
    const offset = (page - 1) * limit;

    let query = `
      SELECT al.*, u.email as user_email, u.full_name as user_name
      FROM audit_logs al
      LEFT JOIN users u ON al.user_id = u.id
      WHERE 1=1
    `;
    const params = [];
    let paramCount = 0;

    if (userId) {
      paramCount++;
      query += ` AND al.user_id = $${paramCount}`;
      params.push(userId);
    }

    if (action) {
      paramCount++;
      query += ` AND al.action = $${paramCount}`;
      params.push(action);
    }

    if (startDate) {
      paramCount++;
      query += ` AND al.created_at >= $${paramCount}`;
      params.push(startDate);
    }

    if (endDate) {
      paramCount++;
      query += ` AND al.created_at <= $${paramCount}`;
      params.push(endDate);
    }

    query += ` ORDER BY al.created_at DESC LIMIT $${paramCount + 1} OFFSET $${paramCount + 2}`;
    params.push(limit, offset);

    const result = await pool.query(query, params);
    const countResult = await pool.query('SELECT COUNT(*) FROM audit_logs');

    res.json({
      logs: result.rows,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: parseInt(countResult.rows[0].count)
      }
    });
  } catch (error) {
    logger.error('Get audit logs error:', error);
    res.status(500).json({ error: 'Failed to get audit logs' });
  }
});

// Database Backup (Export SQL)
router.get('/backup', async (req, res) => {
  try {
    // This is a simplified backup - in production, use pg_dump
    res.setHeader('Content-Type', 'application/sql');
    res.setHeader('Content-Disposition', `attachment; filename=backup-${Date.now()}.sql`);
    
    // Note: Full backup should use pg_dump command
    res.json({ 
      message: 'Backup initiated',
      note: 'For full backup, use pg_dump command: pg_dump -U postgres hotel_management > backup.sql'
    });
  } catch (error) {
    logger.error('Backup error:', error);
    res.status(500).json({ error: 'Backup failed' });
  }
});

module.exports = router;

