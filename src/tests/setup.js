// Test setup file
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-secret-key';
process.env.DB_NAME = 'smart_device_platform_test';

// Increase timeout for database operations
jest.setTimeout(10000);

