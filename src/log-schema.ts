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
    attributes: { type: 'object' },
  },
} as const;
