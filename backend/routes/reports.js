const express = require('express');
const { pool } = require('../config/database');
const { authenticate, requireReceptionist } = require('../middleware/auth');
const { logger } = require('../utils/logger');
const createCsvWriter = require('csv-writer').createObjectCsvStringifier;

const router = express.Router();

router.use(authenticate);
router.use(requireReceptionist);

// Occupancy report
router.get('/occupancy', async (req, res) => {
  try {
    const { startDate, endDate, branchId } = req.query;

    let query = `
      SELECT 
        DATE(check_in_date) as date,
        COUNT(*) as total_check_ins,
        COUNT(DISTINCT room_id) as rooms_occupied,
        SUM(number_of_guests) as total_guests
      FROM bookings
      WHERE 1=1
    `;

    const params = [];
    let paramCount = 0;

    if (startDate) {
      paramCount++;
      query += ` AND check_in_date >= $${paramCount}`;
      params.push(startDate);
    }

    if (endDate) {
      paramCount++;
      query += ` AND check_in_date <= $${paramCount}`;
      params.push(endDate);
    }

    if (branchId) {
      paramCount++;
      query += ` AND branch_id = $${paramCount}`;
      params.push(branchId);
    }

    query += ' GROUP BY DATE(check_in_date) ORDER BY date DESC';

    const result = await pool.query(query, params);
    res.json({ occupancy: result.rows });
  } catch (error) {
    logger.error('Occupancy report error:', error);
    res.status(500).json({ error: 'Failed to generate occupancy report' });
  }
});

// Revenue report
router.get('/revenue', async (req, res) => {
  try {
    const { startDate, endDate, branchId, groupBy = 'day' } = req.query;

    let dateFormat = "DATE(created_at)";
    if (groupBy === 'month') {
      dateFormat = "DATE_TRUNC('month', created_at)";
    } else if (groupBy === 'week') {
      dateFormat = "DATE_TRUNC('week', created_at)";
    }

    let query = `
      SELECT 
        ${dateFormat} as period,
        SUM(amount) as total_revenue,
        COUNT(*) as transaction_count,
        AVG(amount) as average_transaction
      FROM payments p
      JOIN bookings b ON p.booking_id = b.id
      WHERE 1=1
    `;

    const params = [];
    let paramCount = 0;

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

    if (branchId) {
      paramCount++;
      query += ` AND b.branch_id = $${paramCount}`;
      params.push(branchId);
    }

    query += ` GROUP BY ${dateFormat} ORDER BY period DESC`;

    const result = await pool.query(query, params);
    res.json({ revenue: result.rows });
  } catch (error) {
    logger.error('Revenue report error:', error);
    res.status(500).json({ error: 'Failed to generate revenue report' });
  }
});

// Room performance report
router.get('/room-performance', async (req, res) => {
  try {
    const { startDate, endDate, branchId } = req.query;

    let query = `
      SELECT 
        r.id,
        r.room_number,
        rc.name as category_name,
        COUNT(b.id) as total_bookings,
        SUM(b.total_amount) as total_revenue,
        AVG(b.total_amount) as average_revenue,
        SUM(EXTRACT(EPOCH FROM (b.actual_check_out - b.actual_check_in))/86400) as total_nights
      FROM rooms r
      LEFT JOIN room_categories rc ON r.category_id = rc.id
      LEFT JOIN bookings b ON r.id = b.room_id 
        AND b.status = 'checked_out'
        ${startDate ? `AND b.check_in_date >= '${startDate}'` : ''}
        ${endDate ? `AND b.check_out_date <= '${endDate}'` : ''}
      WHERE 1=1
    `;

    const params = [];
    if (branchId) {
      query += ' AND r.branch_id = $1';
      params.push(branchId);
    }

    query += ' GROUP BY r.id, r.room_number, rc.name ORDER BY total_revenue DESC';

    const result = await pool.query(query, params);
    res.json({ roomPerformance: result.rows });
  } catch (error) {
    logger.error('Room performance report error:', error);
    res.status(500).json({ error: 'Failed to generate room performance report' });
  }
});

// Guest history
router.get('/guest-history/:guestId', async (req, res) => {
  try {
    const { guestId } = req.params;

    const bookings = await pool.query(
      `SELECT b.*, 
              r.room_number,
              rc.name as category_name,
              hb.name as branch_name
       FROM bookings b
       JOIN rooms r ON b.room_id = r.id
       LEFT JOIN room_categories rc ON r.category_id = rc.id
       LEFT JOIN hotel_branches hb ON b.branch_id = hb.id
       WHERE b.guest_id = $1
       ORDER BY b.check_in_date DESC`,
      [guestId]
    );

    res.json({ guestHistory: bookings.rows });
  } catch (error) {
    logger.error('Guest history error:', error);
    res.status(500).json({ error: 'Failed to get guest history' });
  }
});

// Export to CSV
router.get('/export/:type', async (req, res) => {
  try {
    const { type } = req.params;
    const { startDate, endDate, branchId } = req.query;

    let data = [];
    let headers = [];

    switch (type) {
      case 'revenue':
        const revenueResult = await pool.query(
          `SELECT p.created_at, p.amount, p.payment_method, 
                  g.first_name, g.last_name, r.room_number
           FROM payments p
           JOIN bookings b ON p.booking_id = b.id
           JOIN guests g ON b.guest_id = g.id
           JOIN rooms r ON b.room_id = r.id
           WHERE 1=1
           ${startDate ? `AND p.created_at >= '${startDate}'` : ''}
           ${endDate ? `AND p.created_at <= '${endDate}'` : ''}
           ${branchId ? `AND b.branch_id = '${branchId}'` : ''}
           ORDER BY p.created_at DESC`
        );
        data = revenueResult.rows;
        headers = [
          { id: 'created_at', title: 'Date' },
          { id: 'amount', title: 'Amount' },
          { id: 'payment_method', title: 'Payment Method' },
          { id: 'first_name', title: 'Guest First Name' },
          { id: 'last_name', title: 'Guest Last Name' },
          { id: 'room_number', title: 'Room Number' }
        ];
        break;

      case 'occupancy':
        const occupancyResult = await pool.query(
          `SELECT DATE(b.check_in_date) as date, 
                  COUNT(*) as bookings,
                  COUNT(DISTINCT b.room_id) as rooms_occupied
           FROM bookings b
           WHERE 1=1
           ${startDate ? `AND b.check_in_date >= '${startDate}'` : ''}
           ${endDate ? `AND b.check_out_date <= '${endDate}'` : ''}
           ${branchId ? `AND b.branch_id = '${branchId}'` : ''}
           GROUP BY DATE(b.check_in_date)
           ORDER BY date DESC`
        );
        data = occupancyResult.rows;
        headers = [
          { id: 'date', title: 'Date' },
          { id: 'bookings', title: 'Bookings' },
          { id: 'rooms_occupied', title: 'Rooms Occupied' }
        ];
        break;

      default:
        return res.status(400).json({ error: 'Invalid export type' });
    }

    const csvWriter = createCsvWriter({ header: headers });
    const csvString = csvWriter.getHeaderString() + csvWriter.stringifyRecords(data);

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename=${type}-${Date.now()}.csv`);
    res.send(csvString);
  } catch (error) {
    logger.error('Export error:', error);
    res.status(500).json({ error: 'Failed to export data' });
  }
});

module.exports = router;

