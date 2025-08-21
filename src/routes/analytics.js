const express = require('express');
const pool = require('../database/config');
const { authenticateToken } = require('../middleware/auth');
const { 
  createLogSchema, 
  logsQuerySchema, 
  usageQuerySchema 
} = require('../validations/analytics');
const { validateRequest, validateQuery } = require('../middleware/validation');
const logger = require('../utils/logger');

const router = express.Router();

// Apply authentication to all analytics routes
router.use(authenticateToken);

// POST /devices/:id/logs - Create log entry
router.post('/:id/logs', validateRequest(createLogSchema), async (req, res) => {
  try {
    const { id } = req.params;
    const { event, value, metadata } = req.body;
    const ownerId = req.user.id;

    // Check if device exists and belongs to user
    const deviceCheck = await pool.query(
      'SELECT id FROM devices WHERE id = $1 AND owner_id = $2',
      [id, ownerId]
    );

    if (deviceCheck.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Device not found'
      });
    }

    // Create log entry
    const result = await pool.query(
      'INSERT INTO device_logs (device_id, event, value, metadata) VALUES ($1, $2, $3, $4) RETURNING *',
      [id, event, value, metadata]
    );

    const log = result.rows[0];

    logger.info('Device log created', { 
      deviceId: id, 
      ownerId,
      event: log.event,
      value: log.value
    });

    res.status(201).json({
      success: true,
      log: {
        id: log.id,
        event: log.event,
        value: log.value,
        metadata: log.metadata,
        timestamp: log.timestamp
      }
    });
  } catch (error) {
    logger.error('Log creation error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// GET /devices/:id/logs - Fetch device logs
router.get('/:id/logs', validateQuery(logsQuerySchema), async (req, res) => {
  try {
    const { id } = req.params;
    const { limit = 10, offset = 0 } = req.query;
    const ownerId = req.user.id;

    // Check if device exists and belongs to user
    const deviceCheck = await pool.query(
      'SELECT id FROM devices WHERE id = $1 AND owner_id = $2',
      [id, ownerId]
    );

    if (deviceCheck.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Device not found'
      });
    }

    // Get logs with pagination
    const logsResult = await pool.query(
      'SELECT * FROM device_logs WHERE device_id = $1 ORDER BY timestamp DESC LIMIT $2 OFFSET $3',
      [id, limit, offset]
    );

    // Get total count for pagination
    const countResult = await pool.query(
      'SELECT COUNT(*) FROM device_logs WHERE device_id = $1',
      [id]
    );

    const totalCount = parseInt(countResult.rows[0].count);

    res.json({
      success: true,
      logs: logsResult.rows.map(log => ({
        id: log.id,
        event: log.event,
        value: log.value,
        metadata: log.metadata,
        timestamp: log.timestamp
      })),
      pagination: {
        limit: parseInt(limit),
        offset: parseInt(offset),
        total: totalCount
      }
    });
  } catch (error) {
    logger.error('Logs fetching error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// GET /devices/:id/usage - Get aggregated usage statistics
router.get('/:id/usage', validateQuery(usageQuerySchema), async (req, res) => {
  try {
    const { id } = req.params;
    const { range = '24h' } = req.query;
    const ownerId = req.user.id;

    // Check if device exists and belongs to user
    const deviceCheck = await pool.query(
      'SELECT id, type FROM devices WHERE id = $1 AND owner_id = $2',
      [id, ownerId]
    );

    if (deviceCheck.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Device not found'
      });
    }

    const device = deviceCheck.rows[0];

    // Calculate time range
    let timeRange;
    switch (range) {
      case '1h':
        timeRange = '1 hour';
        break;
      case '6h':
        timeRange = '6 hours';
        break;
      case '12h':
        timeRange = '12 hours';
        break;
      case '24h':
        timeRange = '24 hours';
        break;
      case '7d':
        timeRange = '7 days';
        break;
      case '30d':
        timeRange = '30 days';
        break;
      default:
        timeRange = '24 hours';
    }

    // Get aggregated usage based on device type
    let usageQuery;
    let usageParams = [id, timeRange];

    if (device.type === 'meter') {
      // For smart meters, sum the values
      usageQuery = `
        SELECT 
          COALESCE(SUM(value), 0) as total_units,
          COUNT(*) as log_count
        FROM device_logs 
        WHERE device_id = $1 
        AND timestamp >= NOW() - INTERVAL '${timeRange}'
        AND event = 'units_consumed'
      `;
    } else {
      // For other devices, count events
      usageQuery = `
        SELECT 
          COUNT(*) as total_events,
          COUNT(DISTINCT event) as unique_events
        FROM device_logs 
        WHERE device_id = $1 
        AND timestamp >= NOW() - INTERVAL '${timeRange}'
      `;
    }

    const usageResult = await pool.query(usageQuery, [id]);

    let response;
    if (device.type === 'meter') {
      response = {
        success: true,
        device_id: id,
        device_type: device.type,
        time_range: range,
        total_units_last_24h: parseFloat(usageResult.rows[0].total_units),
        log_count: parseInt(usageResult.rows[0].log_count)
      };
    } else {
      response = {
        success: true,
        device_id: id,
        device_type: device.type,
        time_range: range,
        total_events: parseInt(usageResult.rows[0].total_events),
        unique_events: parseInt(usageResult.rows[0].unique_events)
      };
    }

    logger.info('Usage statistics retrieved', { 
      deviceId: id, 
      ownerId,
      timeRange: range,
      deviceType: device.type
    });

    res.json(response);
  } catch (error) {
    logger.error('Usage statistics error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

module.exports = router;

