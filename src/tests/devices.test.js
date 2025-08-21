const request = require('supertest');
const app = require('../server');
const pool = require('../database/config');

describe('Device Management Endpoints', () => {
  let authToken;
  let deviceId;

  beforeAll(async () => {
    // Clean up test data
    await pool.query('DELETE FROM device_logs');
    await pool.query('DELETE FROM devices');
    await pool.query('DELETE FROM users');

    // Create test user and get token
    const userData = {
      name: 'Test User',
      email: 'test@example.com',
      password: 'SecurePass123'
    };

    await request(app).post('/auth/signup').send(userData);
    
    const loginResponse = await request(app)
      .post('/auth/login')
      .send({
        email: 'test@example.com',
        password: 'SecurePass123'
      });

    authToken = loginResponse.body.token;
  });

  afterAll(async () => {
    await pool.end();
  });

  describe('POST /devices', () => {
    it('should create a new device successfully', async () => {
      const deviceData = {
        name: 'Test Device',
        type: 'light',
        status: 'active'
      };

      const response = await request(app)
        .post('/devices')
        .set('Authorization', `Bearer ${authToken}`)
        .send(deviceData)
        .expect(201);

      expect(response.body.success).toBe(true);
      expect(response.body.device).toHaveProperty('id');
      expect(response.body.device.name).toBe(deviceData.name);
      expect(response.body.device.type).toBe(deviceData.type);
      expect(response.body.device.status).toBe(deviceData.status);

      deviceId = response.body.device.id;
    });

    it('should validate device data', async () => {
      const invalidDeviceData = {
        name: '', // Invalid: empty name
        type: 'light'
      };

      const response = await request(app)
        .post('/devices')
        .set('Authorization', `Bearer ${authToken}`)
        .send(invalidDeviceData)
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.message).toBe('Validation error');
    });
  });

  describe('GET /devices', () => {
    it('should list user devices', async () => {
      const response = await request(app)
        .get('/devices')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(Array.isArray(response.body.devices)).toBe(true);
      expect(response.body.devices.length).toBeGreaterThan(0);
    });

    it('should filter devices by type', async () => {
      const response = await request(app)
        .get('/devices?type=light')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.devices.every(d => d.type === 'light')).toBe(true);
    });
  });

  describe('PATCH /devices/:id', () => {
    it('should update device successfully', async () => {
      const updateData = {
        name: 'Updated Test Device',
        status: 'maintenance'
      };

      const response = await request(app)
        .patch(`/devices/${deviceId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .send(updateData)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.device.name).toBe(updateData.name);
      expect(response.body.device.status).toBe(updateData.status);
    });

    it('should return 404 for non-existent device', async () => {
      const response = await request(app)
        .patch('/devices/99999')
        .set('Authorization', `Bearer ${authToken}`)
        .send({ name: 'Test' })
        .expect(404);

      expect(response.body.success).toBe(false);
      expect(response.body.message).toBe('Device not found');
    });
  });

  describe('POST /devices/:id/heartbeat', () => {
    it('should update device heartbeat', async () => {
      const heartbeatData = {
        status: 'active'
      };

      const response = await request(app)
        .post(`/devices/${deviceId}/heartbeat`)
        .set('Authorization', `Bearer ${authToken}`)
        .send(heartbeatData)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.message).toBe('Device heartbeat recorded');
      expect(response.body).toHaveProperty('last_active_at');
    });
  });

  describe('DELETE /devices/:id', () => {
    it('should delete device successfully', async () => {
      const response = await request(app)
        .delete(`/devices/${deviceId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.message).toBe('Device deleted successfully');
    });
  });
});
