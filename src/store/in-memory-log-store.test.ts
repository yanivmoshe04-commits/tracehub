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

  it('compares timestamps from different time zones as moments in time', async () => {
    const store = new InMemoryLogStore();
    // 12:00+02:00 is 10:00 UTC, so it is older than 11:00 UTC.
    await store.save(makeLog({ timestamp: '2026-12-08T12:00:00+02:00', message: 'older' }));
    await store.save(makeLog({ timestamp: '2026-12-08T11:00:00Z', message: 'newer' }));

    const all = await store.search({});
    const fromLater = await store.search({ from: '2026-12-08T10:30:00Z' });
    const toEarlier = await store.search({ to: '2026-12-08T10:30:00Z' });

    expect(all.map((log) => log.message)).toEqual(['newer', 'older']);
    expect(fromLater.map((log) => log.message)).toEqual(['newer']);
    expect(toEarlier.map((log) => log.message)).toEqual(['older']);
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

  it('filters by text in any letter case', async () => {
    const store = new InMemoryLogStore();
    await store.save(makeLog({ message: 'Payment declined' }));
    await store.save(makeLog({ message: 'User logged in' }));

    const result = await store.search({ text: 'PAYMENT' });

    expect(result).toHaveLength(1);
    expect(result[0].message).toBe('Payment declined');
  });

  it('filters by service', async () => {
    const store = new InMemoryLogStore();
    await store.save(makeLog({ service: 'payments' }));
    await store.save(makeLog({ service: 'users' }));

    const result = await store.search({ service: 'payments' });

    expect(result).toHaveLength(1);
    expect(result[0].service).toBe('payments');
  });

  it('filters by part of the service name in any letter case', async () => {
    const store = new InMemoryLogStore();
    await store.save(makeLog({ service: 'payments' }));
    await store.save(makeLog({ service: 'users' }));

    const result = await store.search({ service: 'PAY' });

    expect(result).toHaveLength(1);
    expect(result[0].service).toBe('payments');
  });

  it('returns one empty bucket per minute, oldest first', async () => {
    const store = new InMemoryLogStore();
    const now = new Date('2026-12-25T12:00:30.000Z');

    const result = await store.countErrorsPerMinute(now, 3);

    expect(result).toEqual([
      { time: '2026-12-25T11:58:00.000Z', count: 0 },
      { time: '2026-12-25T11:59:00.000Z', count: 0 },
      { time: '2026-12-25T12:00:00.000Z', count: 0 },
    ]);
  });

  it('counts only errors, in the right minute', async () => {
    const store = new InMemoryLogStore();
    const now = new Date('2026-12-25T12:00:30.000Z');
    await store.save(makeLog({ level: 'error', timestamp: '2026-12-25T11:59:10.000Z' }));
    await store.save(makeLog({ level: 'error', timestamp: '2026-12-25T12:00:05.000Z' }));
    await store.save(makeLog({ level: 'error', timestamp: '2026-12-25T12:00:20.000Z' }));
    await store.save(makeLog({ level: 'info', timestamp: '2026-12-25T12:00:15.000Z' }));

    const result = await store.countErrorsPerMinute(now, 3);

    expect(result.map((b) => b.count)).toEqual([0, 1, 2]);
  });

  it('ignores errors outside the window', async () => {
    const store = new InMemoryLogStore();
    const now = new Date('2026-12-25T12:00:30.000Z');
    await store.save(makeLog({ level: 'error', timestamp: '2026-12-25T11:50:00.000Z' }));
    await store.save(makeLog({ level: 'error', timestamp: '2026-12-25T12:05:00.000Z' }));

    const result = await store.countErrorsPerMinute(now, 3);

    expect(result.map((b) => b.count)).toEqual([0, 0, 0]);
  });
});
