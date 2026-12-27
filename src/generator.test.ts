import { describe, it, expect } from 'vitest';
import { createErrorLog } from './generator.ts';

describe('createErrorLog', () => {
  it('creates a log with level error', () => {
    const log = createErrorLog('Card declined', 'payments');

    expect(log.level).toBe('error');
  });

  it('creates a log with the provided message and service', () => {
    const message = 'Card declined';
    const service = 'payments';
    const log = createErrorLog(message, service);

    expect(log.message).toBe(message);
    expect(log.service).toBe(service);
  });

  it('creates a log with attributes containing errorCode and orderId', () => {
    const log = createErrorLog('Card declined', 'payments');

    expect(log.attributes).toHaveProperty('errorCode');
    expect(log.attributes).toHaveProperty('orderId');
  });
});
