const express = require('express');
const { body, validationResult } = require('express-validator');
const { pool } = require('../config/database');
const { authenticate, requireReceptionist } = require('../middleware/auth');
const { createAuditLog } = require('../utils/auditLogger');
const { logger } = require('../utils/logger');

const router = express.Router();

router.use(authenticate);
router.use(requireReceptionist);

// Get room availability
router.get('/rooms/availability', async (req, res) => {
  try {
    const { checkIn, checkOut, branchId } = req.query;

    if (!checkIn || !checkOut) {
      return res.status(400).json({ error: 'Check-in and check-out dates required' });
    }

    // Get all rooms with their current status
    const roomsQuery = branchId 
      ? 'SELECT * FROM rooms WHERE branch_id = $1 ORDER BY room_number'
      : 'SELECT * FROM rooms ORDER BY room_number';
    
    const roomsParams = branchId ? [branchId] : [];
    const rooms = await pool.query(roomsQuery, roomsParams);

    // Check which rooms are booked for the date range
    const bookedRooms = await pool.query(
      `SELECT DISTINCT room_id FROM bookings 
       WHERE status = 'checked_in' 
       AND (
         (check_in_date::date <= $1 AND check_out_date >= $1)
         OR (check_in_date::date <= $2 AND check_out_date >= $2)
         OR (check_in_date::date >= $1 AND check_out_date <= $2)
       )`,
      [checkIn, checkOut]
    );

    const bookedRoomIds = new Set(bookedRooms.rows.map(r => r.room_id));

    const availableRooms = rooms.rows
      .filter(room => room.status === 'available' && !bookedRoomIds.has(room.id))
      .map(room => ({
        ...room,
        available: true
      }));

    res.json({ availableRooms, total: availableRooms.length });
  } catch (error) {
    logger.error('Get availability error:', error);
    res.status(500).json({ error: 'Failed to get room availability' });
  }
});

// Get all rooms with status
router.get('/rooms', async (req, res) => {
  try {
    const { branchId, status } = req.query;

    let query = `
      SELECT r.*, rc.name as category_name, rc.base_rate as category_rate
      FROM rooms r
      LEFT JOIN room_categories rc ON r.category_id = rc.id
      WHERE 1=1
    `;
    const params = [];
    let paramCount = 0;

    if (branchId) {
      paramCount++;
      query += ` AND r.branch_id = $${paramCount}`;
      params.push(branchId);
    }

    if (status) {
      paramCount++;
      query += ` AND r.status = $${paramCount}`;
      params.push(status);
    }

    query += ' ORDER BY r.room_number';

    const result = await pool.query(query, params);
    res.json({ rooms: result.rows });
  } catch (error) {
    logger.error('Get rooms error:', error);
    res.status(500).json({ error: 'Failed to get rooms' });
  }
});

// Create Guest
router.post('/guests', [
  body('firstName').notEmpty(),
  body('lastName').notEmpty(),
  body('email').optional().isEmail(),
  body('phone').optional().notEmpty()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { firstName, lastName, email, phone, nationality, idType, idNumber, address, dateOfBirth, specialRequests } = req.body;

    const result = await pool.query(
      `INSERT INTO guests (first_name, last_name, email, phone, nationality, id_type, id_number, address, date_of_birth, special_requests)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
       RETURNING *`,
      [firstName, lastName, email, phone, nationality, idType, idNumber, address, dateOfBirth, specialRequests]
    );

    createAuditLog({
      userId: req.user.id,
      action: 'guest_created',
      entityType: 'guest',
      entityId: result.rows[0].id,
      newValues: { firstName, lastName, email },
      ipAddress: req.ip,
      userAgent: req.get('user-agent')
    });

    res.status(201).json({ guest: result.rows[0] });
  } catch (error) {
    logger.error('Create guest error:', error);
    res.status(500).json({ error: 'Failed to create guest' });
  }
});

// Create Reservation
router.post('/reservations', [
  body('guestId').isUUID(),
  body('roomId').isUUID(),
  body('checkInDate').isISO8601(),
  body('checkOutDate').isISO8601(),
  body('totalAmount').isFloat({ min: 0 })
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { guestId, roomId, checkInDate, checkOutDate, numberOfGuests, source, totalAmount, depositAmount, specialRequests } = req.body;

    // Get branch from room
    const roomResult = await pool.query('SELECT branch_id FROM rooms WHERE id = $1', [roomId]);
    if (roomResult.rows.length === 0) {
      return res.status(404).json({ error: 'Room not found' });
    }
    const branchId = roomResult.rows[0].branch_id;

    const result = await pool.query(
      `INSERT INTO reservations (branch_id, guest_id, room_id, check_in_date, check_out_date, number_of_guests, source, total_amount, deposit_amount, special_requests, created_by)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
       RETURNING *`,
      [branchId, guestId, roomId, checkInDate, checkOutDate, numberOfGuests || 1, source || 'internal', totalAmount, depositAmount || 0, specialRequests, req.user.id]
    );

    createAuditLog({
      userId: req.user.id,
      action: 'reservation_created',
      entityType: 'reservation',
      entityId: result.rows[0].id,
      newValues: { guestId, roomId, checkInDate, checkOutDate },
      branchId,
      ipAddress: req.ip,
      userAgent: req.get('user-agent')
    });

    res.status(201).json({ reservation: result.rows[0] });
  } catch (error) {
    logger.error('Create reservation error:', error);
    res.status(500).json({ error: 'Failed to create reservation' });
  }
});

// Check-In Guest
router.post('/check-in', [
  body('reservationId').optional().isUUID(),
  body('guestId').isUUID(),
  body('roomId').isUUID(),
  body('checkInDate').isISO8601(),
  body('checkOutDate').isISO8601(),
  body('totalAmount').isFloat({ min: 0 })
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { reservationId, guestId, roomId, checkInDate, checkOutDate, numberOfGuests, baseRate, totalAmount, paymentMethod, depositAmount, notes } = req.body;

    // Get branch from room
    const roomResult = await pool.query('SELECT branch_id FROM rooms WHERE id = $1', [roomId]);
    if (roomResult.rows.length === 0) {
      return res.status(404).json({ error: 'Room not found' });
    }
    const branchId = roomResult.rows[0].branch_id;

    // Start transaction
    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      // Create booking
      const bookingResult = await client.query(
        `INSERT INTO bookings (reservation_id, branch_id, guest_id, room_id, check_in_date, check_out_date, actual_check_in, number_of_guests, status, base_rate, total_amount, balance, payment_method, notes, checked_in_by)
         VALUES ($1, $2, $3, $4, $5, $6, NOW(), $7, 'checked_in', $8, $9, $10, $11, $12, $13)
         RETURNING *`,
        [reservationId, branchId, guestId, roomId, checkInDate, checkOutDate, numberOfGuests || 1, baseRate, totalAmount, totalAmount - (depositAmount || 0), paymentMethod, notes, req.user.id]
      );

      const booking = bookingResult.rows[0];

      // Update room status
      await client.query('UPDATE rooms SET status = $1 WHERE id = $2', ['occupied', roomId]);

      // Update reservation status if exists
      if (reservationId) {
        await client.query('UPDATE reservations SET status = $1 WHERE id = $2', ['checked_in', reservationId]);
      }

      // Record deposit payment if provided
      if (depositAmount && depositAmount > 0) {
        await client.query(
          `INSERT INTO payments (booking_id, amount, payment_method, payment_type, processed_by)
           VALUES ($1, $2, $3, 'deposit', $4)`,
          [booking.id, depositAmount, paymentMethod, req.user.id]
        );
      }

      await client.query('COMMIT');

      createAuditLog({
        userId: req.user.id,
        action: 'guest_checked_in',
        entityType: 'booking',
        entityId: booking.id,
        newValues: { guestId, roomId, checkInDate },
        branchId,
        ipAddress: req.ip,
        userAgent: req.get('user-agent')
      });

      res.status(201).json({ booking });
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  } catch (error) {
    logger.error('Check-in error:', error);
    res.status(500).json({ error: 'Failed to check-in guest' });
  }
});

// Check-Out Guest
router.post('/check-out/:bookingId', async (req, res) => {
  try {
    const { bookingId } = req.params;
    const { finalAmount, paymentMethod, notes } = req.body;

    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      // Get booking
      const bookingResult = await client.query('SELECT * FROM bookings WHERE id = $1', [bookingId]);
      if (bookingResult.rows.length === 0) {
        return res.status(404).json({ error: 'Booking not found' });
      }

      const booking = bookingResult.rows[0];

      // Get all charges
      const chargesResult = await client.query('SELECT COALESCE(SUM(total), 0) as total FROM charges WHERE booking_id = $1', [bookingId]);
      const chargesTotal = parseFloat(chargesResult.rows[0].total || 0);

      const finalTotal = finalAmount || (parseFloat(booking.total_amount) + chargesTotal);
      const balance = finalTotal - parseFloat(booking.paid_amount);

      // Record final payment if balance > 0
      if (balance > 0) {
        await client.query(
          `INSERT INTO payments (booking_id, amount, payment_method, payment_type, processed_by, notes)
           VALUES ($1, $2, $3, 'full_payment', $4, $5)`,
          [bookingId, balance, paymentMethod, req.user.id, notes]
        );
      }

      // Update booking
      await client.query(
        `UPDATE bookings SET status = 'checked_out', actual_check_out = NOW(), checked_out_by = $1, total_amount = $2, balance = 0 WHERE id = $3`,
        [req.user.id, finalTotal, bookingId]
      );

      // Update room status
      await client.query('UPDATE rooms SET status = $1 WHERE id = $2', ['dirty', booking.room_id]);

      // Update reservation if exists
      if (booking.reservation_id) {
        await client.query('UPDATE reservations SET status = $1 WHERE id = $2', ['checked_out', booking.reservation_id]);
      }

      await client.query('COMMIT');

      createAuditLog({
        userId: req.user.id,
        action: 'guest_checked_out',
        entityType: 'booking',
        entityId: bookingId,
        newValues: { finalAmount: finalTotal },
        branchId: booking.branch_id,
        ipAddress: req.ip,
        userAgent: req.get('user-agent')
      });

      res.json({ message: 'Guest checked out successfully', bookingId });
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  } catch (error) {
    logger.error('Check-out error:', error);
    res.status(500).json({ error: 'Failed to check-out guest' });
  }
});

// Get active bookings
router.get('/bookings/active', async (req, res) => {
  try {
    const { branchId } = req.query;

    let query = `
      SELECT b.*, 
             g.first_name, g.last_name, g.email, g.phone,
             r.room_number, r.floor,
             rc.name as category_name
      FROM bookings b
      JOIN guests g ON b.guest_id = g.id
      JOIN rooms r ON b.room_id = r.id
      LEFT JOIN room_categories rc ON r.category_id = rc.id
      WHERE b.status = 'checked_in'
    `;

    const params = [];
    if (branchId) {
      query += ' AND b.branch_id = $1';
      params.push(branchId);
    }

    query += ' ORDER BY b.check_in_date DESC';

    const result = await pool.query(query, params);
    res.json({ bookings: result.rows });
  } catch (error) {
    logger.error('Get active bookings error:', error);
    res.status(500).json({ error: 'Failed to get active bookings' });
  }
});

// Add charge to booking
router.post('/bookings/:bookingId/charges', [
  body('chargeType').notEmpty(),
  body('amount').isFloat({ min: 0 }),
  body('description').optional()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { bookingId } = req.params;
    const { chargeType, description, amount, quantity = 1 } = req.body;

    const total = amount * quantity;

    const result = await pool.query(
      `INSERT INTO charges (booking_id, charge_type, description, amount, quantity, total, added_by)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [bookingId, chargeType, description, amount, quantity, total, req.user.id]
    );

    // Update booking balance
    await pool.query(
      'UPDATE bookings SET total_amount = total_amount + $1, balance = balance + $1 WHERE id = $2',
      [total, bookingId]
    );

    createAuditLog({
      userId: req.user.id,
      action: 'charge_added',
      entityType: 'charge',
      entityId: result.rows[0].id,
      newValues: { bookingId, chargeType, amount: total },
      ipAddress: req.ip,
      userAgent: req.get('user-agent')
    });

    res.status(201).json({ charge: result.rows[0] });
  } catch (error) {
    logger.error('Add charge error:', error);
    res.status(500).json({ error: 'Failed to add charge' });
  }
});

// Get reservations
router.get('/reservations', async (req, res) => {
  try {
    const { status, branchId } = req.query;

    let query = `
      SELECT r.*, 
             g.first_name, g.last_name, g.email, g.phone,
             rm.room_number
      FROM reservations r
      JOIN guests g ON r.guest_id = g.id
      LEFT JOIN rooms rm ON r.room_id = rm.id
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

    query += ' ORDER BY r.check_in_date DESC';

    const result = await pool.query(query, params);
    res.json({ reservations: result.rows });
  } catch (error) {
    logger.error('Get reservations error:', error);
    res.status(500).json({ error: 'Failed to get reservations' });
  }
});

module.exports = router;

