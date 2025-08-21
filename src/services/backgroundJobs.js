const cron = require('node-cron');
const pool = require('../database/config');
const logger = require('../utils/logger');

// Auto-deactivate devices that haven't sent heartbeat in 24 hours
const deactivateInactiveDevices = async () => {
  try {
    const result = await pool.query(`
      UPDATE devices 
      SET status = 'inactive', updated_at = NOW() 
      WHERE last_active_at < NOW() - INTERVAL '24 hours' 
      AND status = 'active'
      RETURNING id, name, owner_id
    `);

    if (result.rows.length > 0) {
      logger.info('Auto-deactivated inactive devices', {
        count: result.rows.length,
        devices: result.rows.map(d => ({ id: d.id, name: d.name, owner_id: d.owner_id }))
      });
    }
  } catch (error) {
    logger.error('Error in deactivateInactiveDevices job:', error);
  }
};

// Clean up old logs (older than 90 days)
const cleanupOldLogs = async () => {
  try {
    const result = await pool.query(`
      DELETE FROM device_logs 
      WHERE timestamp < NOW() - INTERVAL '90 days'
    `);

    if (result.rowCount > 0) {
      logger.info('Cleaned up old device logs', {
        deletedCount: result.rowCount
      });
    }
  } catch (error) {
    logger.error('Error in cleanupOldLogs job:', error);
  }
};

// Generate daily usage reports
const generateDailyReports = async () => {
  try {
    const result = await pool.query(`
      SELECT 
        d.id,
        d.name,
        d.type,
        d.owner_id,
        COUNT(dl.id) as log_count,
        COALESCE(SUM(CASE WHEN dl.event = 'units_consumed' THEN dl.value ELSE 0 END), 0) as total_units
      FROM devices d
      LEFT JOIN device_logs dl ON d.id = dl.device_id 
        AND dl.timestamp >= NOW() - INTERVAL '24 hours'
      WHERE d.status = 'active'
      GROUP BY d.id, d.name, d.type, d.owner_id
      HAVING COUNT(dl.id) > 0
    `);

    if (result.rows.length > 0) {
      logger.info('Generated daily usage report', {
        activeDevices: result.rows.length,
        totalLogs: result.rows.reduce((sum, row) => sum + parseInt(row.log_count), 0)
      });
    }
  } catch (error) {
    logger.error('Error in generateDailyReports job:', error);
  }
};

// Start all background jobs
const startBackgroundJobs = () => {
  // Run every hour
  cron.schedule('0 * * * *', () => {
    logger.info('Starting hourly background jobs');
    deactivateInactiveDevices();
  });

  // Run daily at 2 AM
  cron.schedule('0 2 * * *', () => {
    logger.info('Starting daily background jobs');
    cleanupOldLogs();
    generateDailyReports();
  });

  logger.info('Background jobs started');
};

// Stop all background jobs
const stopBackgroundJobs = () => {
  cron.getTasks().forEach(task => task.stop());
  logger.info('Background jobs stopped');
};

module.exports = {
  startBackgroundJobs,
  stopBackgroundJobs,
  deactivateInactiveDevices,
  cleanupOldLogs,
  generateDailyReports
};

