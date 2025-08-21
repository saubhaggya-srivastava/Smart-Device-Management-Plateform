const express = require('express');
const pool = require('../database/config');
const { authenticateToken } = require('../middleware/auth');
const { 
  createDeviceSchema, 
  updateDeviceSchema, 
  heartbeatSchema,
  deviceQuerySchema 
} = require('../validations/devices');
const { validateRequest, validateQuery } = require('../middleware/validation');
const logger = require('../utils/logger');

const router = express.Router();

// Apply authentication to all device routes
router.use(authenticateToken);

// POST /devices - Register new device
router.post('/', validateRequest(createDeviceSchema), async (req, res) => {
  try {
    const { name, type, status = 'active' } = req.body;
    const ownerId = req.user.id;

    const result = await pool.query(
      'INSERT INTO devices (name, type, status, owner_id) VALUES ($1, $2, $3, $4) RETURNING *',
      [name, type, status, ownerId]
    );

    const device = result.rows[0];

    logger.info('Device registered successfully', { 
      deviceId: device.id, 
      ownerId: device.owner_id,
      type: device.type 
    });

    res.status(201).json({
      success: true,
      device: {
        id: device.id,
        name: device.name,
        type: device.type,
        status: device.status,
        last_active_at: device.last_active_at,
        owner_id: device.owner_id
      }
    });
  } catch (error) {
    logger.error('Device registration error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// GET /devices - List devices with filtering
router.get('/', validateQuery(deviceQuerySchema), async (req, res) => {
  try {
    const { type, status, limit = 10, offset = 0 } = req.query;
    const ownerId = req.user.id;

    let query = 'SELECT * FROM devices WHERE owner_id = $1';
    let params = [ownerId];
    let paramCount = 1;

    if (type) {
      paramCount++;
      query += ` AND type = $${paramCount}`;
      params.push(type);
    }

    if (status) {
      paramCount++;
      query += ` AND status = $${paramCount}`;
      params.push(status);
    }

    query += ` ORDER BY created_at DESC LIMIT $${paramCount + 1} OFFSET $${paramCount + 2}`;
    params.push(limit, offset);

    const result = await pool.query(query, params);

    res.json({
      success: true,
      devices: result.rows.map(device => ({
        id: device.id,
        name: device.name,
        type: device.type,
        status: device.status,
        last_active_at: device.last_active_at,
        owner_id: device.owner_id,
        created_at: device.created_at
      })),
      pagination: {
        limit: parseInt(limit),
        offset: parseInt(offset),
        total: result.rows.length
      }
    });
  } catch (error) {
    logger.error('Device listing error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// PATCH /devices/:id - Update device details
router.patch('/:id', validateRequest(updateDeviceSchema), async (req, res) => {
  try {
    const { id } = req.params;
    const { name, type, status } = req.body;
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

    // Build update query dynamically
    const updates = [];
    const values = [];
    let paramCount = 0;

    if (name !== undefined) {
      paramCount++;
      updates.push(`name = $${paramCount}`);
      values.push(name);
    }

    if (type !== undefined) {
      paramCount++;
      updates.push(`type = $${paramCount}`);
      values.push(type);
    }

    if (status !== undefined) {
      paramCount++;
      updates.push(`status = $${paramCount}`);
      values.push(status);
    }

    if (updates.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No fields to update'
      });
    }

    paramCount++;
    values.push(new Date()); // updated_at
    paramCount++;
    values.push(id); // device id
    paramCount++;
    values.push(ownerId); // owner id

    const query = `
      UPDATE devices 
      SET ${updates.join(', ')}, updated_at = $${paramCount - 2}
      WHERE id = $${paramCount - 1} AND owner_id = $${paramCount}
      RETURNING *
    `;

    const result = await pool.query(query, values);
    const device = result.rows[0];

    logger.info('Device updated successfully', { 
      deviceId: device.id, 
      ownerId: device.owner_id 
    });

    res.json({
      success: true,
      device: {
        id: device.id,
        name: device.name,
        type: device.type,
        status: device.status,
        last_active_at: device.last_active_at,
        owner_id: device.owner_id,
        updated_at: device.updated_at
      }
    });
  } catch (error) {
    logger.error('Device update error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// DELETE /devices/:id - Remove device
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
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

    // Delete device (cascade will handle logs)
    await pool.query(
      'DELETE FROM devices WHERE id = $1 AND owner_id = $2',
      [id, ownerId]
    );

    logger.info('Device deleted successfully', { 
      deviceId: id, 
      ownerId 
    });

    res.json({
      success: true,
      message: 'Device deleted successfully'
    });
  } catch (error) {
    logger.error('Device deletion error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// POST /devices/:id/heartbeat - Update device heartbeat
router.post('/:id/heartbeat', validateRequest(heartbeatSchema), async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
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

    // Update heartbeat
    const result = await pool.query(
      'UPDATE devices SET last_active_at = $1, status = $2, updated_at = $1 WHERE id = $3 AND owner_id = $4 RETURNING last_active_at',
      [new Date(), status, id, ownerId]
    );

    const device = result.rows[0];

    logger.info('Device heartbeat recorded', { 
      deviceId: id, 
      ownerId,
      status,
      lastActiveAt: device.last_active_at
    });

    res.json({
      success: true,
      message: 'Device heartbeat recorded',
      last_active_at: device.last_active_at
    });
  } catch (error) {
    logger.error('Device heartbeat error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

module.exports = router;

