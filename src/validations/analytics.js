const Joi = require('joi');

const createLogSchema = Joi.object({
  event: Joi.string().min(2).max(255).required(),
  value: Joi.number().precision(2),
  metadata: Joi.object()
});

const logsQuerySchema = Joi.object({
  limit: Joi.number().integer().min(1).max(100).default(10),
  offset: Joi.number().integer().min(0).default(0)
});

const usageQuerySchema = Joi.object({
  range: Joi.string().valid('1h', '6h', '12h', '24h', '7d', '30d').default('24h')
});

module.exports = {
  createLogSchema,
  logsQuerySchema,
  usageQuerySchema
};

