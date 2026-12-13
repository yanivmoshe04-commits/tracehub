import { describe, it, expect } from 'vitest';
import { buildApp } from './app.ts';
import { InMemoryLogStore } from './store/in-memory-log-store.ts';

describe('POST /logs', () => {
  it('saves the log and returns 201', async () => {
    const store = new InMemoryLogStore();
    const app = buildApp(store);

    const response = await app.inject({
      method: 'POST',
      url: '/logs',
      payload: {
        timestamp: '2026-12-13T14:00:00.000Z',
        level: 'error',
        service: 'payments',
        message: 'Card declined',
      },
    });

    expect(response.statusCode).toBe(201);

    const saved = await store.search({});
    expect(saved).toHaveLength(1);
    expect(saved[0].message).toBe('Card declined');
  });
});
