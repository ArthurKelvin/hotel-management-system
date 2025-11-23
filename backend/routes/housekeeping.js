const express = require('express');
const { body, validationResult } = require('express-validator');
const { pool } = require('../config/database');
const { authenticate, authorize } = require('../middleware/auth');
const { createAuditLog } = require('../utils/auditLogger');
const { logger } = require('../utils/logger');

const router = express.Router();

router.use(authenticate);
router.use(authorize('super_admin', 'hotel_manager', 'housekeeping'));

// Get rooms needing attention
router.get('/rooms', async (req, res) => {
  try {
    const { status, branchId } = req.query;

    let query = `
      SELECT r.*, 
             rc.name as category_name,
             b.id as booking_id,
             g.first_name, g.last_name
      FROM rooms r
      LEFT JOIN room_categories rc ON r.category_id = rc.id
      LEFT JOIN bookings b ON r.id = b.room_id AND b.status = 'checked_in'
      LEFT JOIN guests g ON b.guest_id = g.id
      WHERE 1=1
    `;

    const params = [];
    let paramCount = 0;

    if (status) {
      paramCount++;
      query += ` AND r.status = $${paramCount}`;
      params.push(status);
    }

    if (branchId) {
      paramCount++;
      query += ` AND r.branch_id = $${paramCount}`;
      params.push(branchId);
    }

    query += ' ORDER BY r.room_number';

    const result = await pool.query(query, params);
    res.json({ rooms: result.rows });
  } catch (error) {
    logger.error('Get rooms error:', error);
    res.status(500).json({ error: 'Failed to get rooms' });
  }
});

// Update room status
router.put('/rooms/:roomId/status', [
  body('status').isIn(['available', 'occupied', 'maintenance', 'dirty', 'cleaning'])
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { roomId } = req.params;
    const { status, notes } = req.body;

    // Get old status
    const oldRoom = await pool.query('SELECT * FROM rooms WHERE id = $1', [roomId]);
    if (oldRoom.rows.length === 0) {
      return res.status(404).json({ error: 'Room not found' });
    }

    await pool.query(
      'UPDATE rooms SET status = $1, updated_at = NOW() WHERE id = $2',
      [status, roomId]
    );

    const newRoom = await pool.query('SELECT * FROM rooms WHERE id = $1', [roomId]);

    createAuditLog({
      userId: req.user.id,
      action: 'room_status_updated',
      entityType: 'room',
      entityId: roomId,
      oldValues: { status: oldRoom.rows[0].status },
      newValues: { status },
      ipAddress: req.ip,
      userAgent: req.get('user-agent')
    });

    res.json({ room: newRoom.rows[0] });
  } catch (error) {
    logger.error('Update room status error:', error);
    res.status(500).json({ error: 'Failed to update room status' });
  }
});

// Create housekeeping task
router.post('/tasks', [
  body('roomId').isUUID(),
  body('taskType').isIn(['cleaning', 'maintenance', 'inspection']),
  body('priority').optional().isIn(['low', 'normal', 'high', 'urgent'])
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { roomId, assignedTo, taskType, priority = 'normal', notes } = req.body;

    const result = await pool.query(
      `INSERT INTO housekeeping_tasks (room_id, assigned_to, task_type, priority, notes, status)
       VALUES ($1, $2, $3, $4, $5, 'pending')
       RETURNING *`,
      [roomId, assignedTo || req.user.id, taskType, priority, notes]
    );

    createAuditLog({
      userId: req.user.id,
      action: 'housekeeping_task_created',
      entityType: 'housekeeping_task',
      entityId: result.rows[0].id,
      newValues: { roomId, taskType, priority },
      ipAddress: req.ip,
      userAgent: req.get('user-agent')
    });

    res.status(201).json({ task: result.rows[0] });
  } catch (error) {
    logger.error('Create task error:', error);
    res.status(500).json({ error: 'Failed to create task' });
  }
});

// Get tasks
router.get('/tasks', async (req, res) => {
  try {
    const { status, assignedTo, roomId } = req.query;

    let query = `
      SELECT ht.*, 
             r.room_number,
             u.full_name as assigned_to_name
      FROM housekeeping_tasks ht
      JOIN rooms r ON ht.room_id = r.id
      LEFT JOIN users u ON ht.assigned_to = u.id
      WHERE 1=1
    `;

    const params = [];
    let paramCount = 0;

    if (status) {
      paramCount++;
      query += ` AND ht.status = $${paramCount}`;
      params.push(status);
    }

    if (assignedTo) {
      paramCount++;
      query += ` AND ht.assigned_to = $${paramCount}`;
      params.push(assignedTo);
    }

    if (roomId) {
      paramCount++;
      query += ` AND ht.room_id = $${paramCount}`;
      params.push(roomId);
    }

    query += ' ORDER BY ht.created_at DESC';

    const result = await pool.query(query, params);
    res.json({ tasks: result.rows });
  } catch (error) {
    logger.error('Get tasks error:', error);
    res.status(500).json({ error: 'Failed to get tasks' });
  }
});

// Update task status
router.put('/tasks/:taskId', [
  body('status').optional().isIn(['pending', 'in_progress', 'completed', 'skipped'])
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { taskId } = req.params;
    const { status, notes } = req.body;

    const oldTask = await pool.query('SELECT * FROM housekeeping_tasks WHERE id = $1', [taskId]);
    if (oldTask.rows.length === 0) {
      return res.status(404).json({ error: 'Task not found' });
    }

    const updates = [];
    const params = [];
    let paramCount = 0;

    if (status) {
      paramCount++;
      updates.push(`status = $${paramCount}`);
      params.push(status);

      if (status === 'in_progress') {
        paramCount++;
        updates.push(`started_at = NOW()`);
      } else if (status === 'completed') {
        paramCount++;
        updates.push(`completed_at = NOW()`);
      }
    }

    if (notes) {
      paramCount++;
      updates.push(`notes = $${paramCount}`);
      params.push(notes);
    }

    if (updates.length === 0) {
      return res.status(400).json({ error: 'No fields to update' });
    }

    paramCount++;
    params.push(taskId);

    await pool.query(
      `UPDATE housekeeping_tasks SET ${updates.join(', ')}, updated_at = NOW() WHERE id = $${paramCount}`,
      params
    );

    const newTask = await pool.query('SELECT * FROM housekeeping_tasks WHERE id = $1', [taskId]);

    createAuditLog({
      userId: req.user.id,
      action: 'housekeeping_task_updated',
      entityType: 'housekeeping_task',
      entityId: taskId,
      oldValues: oldTask.rows[0],
      newValues: newTask.rows[0],
      ipAddress: req.ip,
      userAgent: req.get('user-agent')
    });

    res.json({ task: newTask.rows[0] });
  } catch (error) {
    logger.error('Update task error:', error);
    res.status(500).json({ error: 'Failed to update task' });
  }
});

module.exports = router;

