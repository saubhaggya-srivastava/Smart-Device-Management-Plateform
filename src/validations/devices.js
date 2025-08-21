const Joi = require('joi');

const createDeviceSchema = Joi.object({
  name: Joi.string().min(2).max(255).required(),
  type: Joi.string().min(2).max(100).required(),
  status: Joi.string().valid('active', 'inactive', 'maintenance').default('active')
});

const updateDeviceSchema = Joi.object({
  name: Joi.string().min(2).max(255),
  type: Joi.string().min(2).max(100),
  status: Joi.string().valid('active', 'inactive', 'maintenance')
});

const heartbeatSchema = Joi.object({
  status: Joi.string().valid('active', 'inactive', 'maintenance').required()
});

const deviceQuerySchema = Joi.object({
  type: Joi.string(),
  status: Joi.string().valid('active', 'inactive', 'maintenance'),
  limit: Joi.number().integer().min(1).max(100).default(10),
  offset: Joi.number().integer().min(0).default(0)
});

module.exports = {
  createDeviceSchema,
  updateDeviceSchema,
  heartbeatSchema,
  deviceQuerySchema
};

