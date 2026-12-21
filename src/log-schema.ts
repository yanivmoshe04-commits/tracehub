export const logSchema = {
  type: 'object',
  required: ['timestamp', 'level', 'service', 'message'],
  properties: {
    timestamp: { type: 'string', format: 'date-time' },
    level: {
      type: 'string',
      enum: ['debug', 'info', 'warn', 'error'],
    },
    service: { type: 'string', minLength: 1 },
    message: { type: 'string', minLength: 1 },
    attributes: {
      type: 'object',
      additionalProperties: { type: ['string', 'number', 'boolean'] },
    },
  },
} as const;

export const searchQuerySchema = {
  type: 'object',
  properties: {
    from: { type: 'string', format: 'date-time' },
    to: { type: 'string', format: 'date-time' },
    level: {
      type: 'string',
      enum: ['debug', 'info', 'warn', 'error'],
    },
    service: { type: 'string' },
    text: { type: 'string' },
    limit: { type: 'integer', minimum: 1, maximum: 1000, default: 100 },
  },
} as const;
