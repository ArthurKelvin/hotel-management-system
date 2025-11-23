const express = require('express');
const { body, validationResult } = require('express-validator');
const { pool } = require('../config/database');
const { authenticate, authorize } = require('../middleware/auth');
const { createAuditLog } = require('../utils/auditLogger');
const { logger } = require('../utils/logger');

const router = express.Router();

router.use(authenticate);
router.use(authorize('super_admin', 'hotel_manager', 'accountant', 'receptionist'));

// Record payment
router.post('/payments', [
  body('bookingId').isUUID(),
  body('amount').isFloat({ min: 0 }),
  body('paymentMethod').isIn(['cash', 'card', 'mobile_money', 'bank_transfer', 'other'])
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { bookingId, amount, paymentMethod, paymentType = 'partial', referenceNumber, notes } = req.body;

    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      // Record payment
      const paymentResult = await client.query(
        `INSERT INTO payments (booking_id, amount, payment_method, payment_type, reference_number, notes, processed_by)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         RETURNING *`,
        [bookingId, amount, paymentMethod, paymentType, referenceNumber, notes, req.user.id]
      );

      // Update booking paid amount and balance
      await client.query(
        `UPDATE bookings 
         SET paid_amount = paid_amount + $1, 
             balance = balance - $1 
         WHERE id = $2`,
        [amount, bookingId]
      );

      await client.query('COMMIT');

      createAuditLog({
        userId: req.user.id,
        action: 'payment_recorded',
        entityType: 'payment',
        entityId: paymentResult.rows[0].id,
        newValues: { bookingId, amount, paymentMethod },
        ipAddress: req.ip,
        userAgent: req.get('user-agent')
      });

      res.status(201).json({ payment: paymentResult.rows[0] });
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  } catch (error) {
    logger.error('Record payment error:', error);
    res.status(500).json({ error: 'Failed to record payment' });
  }
});

// Get payments
router.get('/payments', async (req, res) => {
  try {
    const { bookingId, startDate, endDate, paymentMethod, branchId } = req.query;

    let query = `
      SELECT p.*, 
             b.id as booking_id,
             g.first_name, g.last_name,
             r.room_number,
             u.full_name as processed_by_name
      FROM payments p
      JOIN bookings b ON p.booking_id = b.id
      JOIN guests g ON b.guest_id = g.id
      JOIN rooms r ON b.room_id = r.id
      LEFT JOIN users u ON p.processed_by = u.id
      WHERE 1=1
    `;

    const params = [];
    let paramCount = 0;

    if (bookingId) {
      paramCount++;
      query += ` AND p.booking_id = $${paramCount}`;
      params.push(bookingId);
    }

    if (startDate) {
      paramCount++;
      query += ` AND p.created_at >= $${paramCount}`;
      params.push(startDate);
    }

    if (endDate) {
      paramCount++;
      query += ` AND p.created_at <= $${paramCount}`;
      params.push(endDate);
    }

    if (paymentMethod) {
      paramCount++;
      query += ` AND p.payment_method = $${paramCount}`;
      params.push(paymentMethod);
    }

    if (branchId) {
      paramCount++;
      query += ` AND b.branch_id = $${paramCount}`;
      params.push(branchId);
    }

    query += ' ORDER BY p.created_at DESC';

    const result = await pool.query(query, params);
    res.json({ payments: result.rows });
  } catch (error) {
    logger.error('Get payments error:', error);
    res.status(500).json({ error: 'Failed to get payments' });
  }
});

// Daily sales report
router.get('/reports/daily', async (req, res) => {
  try {
    const { date, branchId } = req.query;
    const reportDate = date || new Date().toISOString().split('T')[0];

    let query = `
      SELECT 
        COUNT(DISTINCT p.id) as total_transactions,
        COUNT(DISTINCT p.booking_id) as total_bookings,
        SUM(p.amount) as total_revenue,
        SUM(CASE WHEN p.payment_method = 'cash' THEN p.amount ELSE 0 END) as cash_revenue,
        SUM(CASE WHEN p.payment_method = 'card' THEN p.amount ELSE 0 END) as card_revenue,
        SUM(CASE WHEN p.payment_method = 'mobile_money' THEN p.amount ELSE 0 END) as mobile_money_revenue,
        SUM(CASE WHEN p.payment_method = 'bank_transfer' THEN p.amount ELSE 0 END) as bank_transfer_revenue
      FROM payments p
      JOIN bookings b ON p.booking_id = b.id
      WHERE DATE(p.created_at) = $1
    `;

    const params = [reportDate];

    if (branchId) {
      query += ' AND b.branch_id = $2';
      params.push(branchId);
    }

    const result = await pool.query(query, params);

    res.json({
      date: reportDate,
      summary: result.rows[0]
    });
  } catch (error) {
    logger.error('Daily report error:', error);
    res.status(500).json({ error: 'Failed to generate daily report' });
  }
});

// Get booking charges
router.get('/bookings/:bookingId/charges', async (req, res) => {
  try {
    const { bookingId } = req.params;

    const result = await pool.query(
      `SELECT c.*, u.full_name as added_by_name
       FROM charges c
       LEFT JOIN users u ON c.added_by = u.id
       WHERE c.booking_id = $1
       ORDER BY c.created_at DESC`,
      [bookingId]
    );

    res.json({ charges: result.rows });
  } catch (error) {
    logger.error('Get charges error:', error);
    res.status(500).json({ error: 'Failed to get charges' });
  }
});

module.exports = router;

