const jwt = require('jsonwebtoken');
const { pool } = require('../config/database');
const { logger } = require('../utils/logger');
const { createAuditLog } = require('../utils/auditLogger');

// Verify JWT token
const authenticate = async (req, res, next) => {
  try {
    const token = req.headers.authorization?.split(' ')[1] || req.cookies?.token;

    if (!token) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    
    // Get user from database
    const result = await pool.query(
      'SELECT id, email, full_name, role, is_active, locked_until FROM users WHERE id = $1',
      [decoded.userId]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({ error: 'User not found' });
    }

    const user = result.rows[0];

    // Check if user is active
    if (!user.is_active) {
      return res.status(403).json({ error: 'Account is deactivated' });
    }

    // Check if account is locked
    if (user.locked_until && new Date(user.locked_until) > new Date()) {
      return res.status(403).json({ error: 'Account is temporarily locked' });
    }

    req.user = user;
    next();
  } catch (error) {
    if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({ error: 'Invalid token' });
    }
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({ error: 'Token expired' });
    }
    logger.error('Authentication error:', error);
    return res.status(500).json({ error: 'Authentication failed' });
  }
};

// Role-based authorization
const authorize = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    if (!allowedRoles.includes(req.user.role)) {
      createAuditLog({
        userId: req.user.id,
        action: 'unauthorized_access_attempt',
        entityType: 'route',
        ipAddress: req.ip,
        userAgent: req.get('user-agent')
      });

      return res.status(403).json({ error: 'Insufficient permissions' });
    }

    next();
  };
};

// Super admin only
const requireSuperAdmin = authorize('super_admin');

// Hotel manager or super admin
const requireManager = authorize('super_admin', 'hotel_manager');

// Receptionist or above
const requireReceptionist = authorize('super_admin', 'hotel_manager', 'receptionist');

module.exports = {
  authenticate,
  authorize,
  requireSuperAdmin,
  requireManager,
  requireReceptionist
};

