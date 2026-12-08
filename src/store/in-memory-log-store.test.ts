import { describe, it, expect } from 'vitest';
import { InMemoryLogStore } from './in-memory-log-store.ts';
import type { Log } from '../log.ts';

function makeLog(overrides: Partial<Log> = {}): Log {
  return {
    timestamp: '2026-12-08T10:00:00.000Z',
    level: 'info',
    service: 'payments',
    message: 'Payment received',
    ...overrides,
  };
}

describe('InMemoryLogStore', () => {
  it('returns the logs it saved', async () => {
    const store = new InMemoryLogStore();
    await store.save(makeLog());

    const result = await store.search({});

    expect(result).toHaveLength(1);
  });

  it('filters by level', async () => {
    const store = new InMemoryLogStore();
    await store.save(makeLog());
    await store.save(makeLog({ level: 'error' }));

    const result = await store.search({ level: 'error' });

    expect(result).toHaveLength(1);
    expect(result[0].level).toBe('error');
  });

  it('filters by time range', async () => {
    const store = new InMemoryLogStore();
    await store.save(makeLog({ timestamp: '2026-12-08T09:00:00.000Z' }));
    await store.save(makeLog({ timestamp: '2026-12-08T10:00:00.000Z' }));
    await store.save(makeLog({ timestamp: '2026-12-08T11:00:00.000Z' }));

    const result = await store.search({
      from: '2026-12-08T10:00:00.000Z',
      to: '2026-12-08T10:00:00.000Z',
    });

    expect(result).toHaveLength(1);
    expect(result[0].timestamp).toBe('2026-12-08T10:00:00.000Z');
  });

  it('filters by limit', async () => {
    const store = new InMemoryLogStore();
    await store.save(makeLog({ timestamp: '2026-12-08T09:00:00.000Z' }));
    await store.save(makeLog({ timestamp: '2026-12-08T10:00:00.000Z' }));
    await store.save(makeLog({ timestamp: '2026-12-08T11:00:00.000Z' }));

    const result = await store.search({ limit: 2 });

    expect(result).toHaveLength(2);
    expect(result[0].timestamp).toBe('2026-12-08T11:00:00.000Z');
    expect(result[1].timestamp).toBe('2026-12-08T10:00:00.000Z');
  });

  it('filters by text', async () => {
    const store = new InMemoryLogStore();
    await store.save(makeLog({ message: 'Payment received' }));
    await store.save(makeLog({ message: 'Payment failed' }));

    const result = await store.search({ text: 'failed' });

    expect(result).toHaveLength(1);
    expect(result[0].message).toBe('Payment failed');
  });

    it('filters by service', async () => {
      const store = new InMemoryLogStore();
      await store.save(makeLog({ service: 'payments' }));
      await store.save(makeLog({ service: 'users' }));

      const result = await store.search({ service: 'payments' });

      expect(result).toHaveLength(1);
      expect(result[0].service).toBe('payments');
    });
});
