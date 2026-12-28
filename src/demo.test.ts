import { describe, expect, it } from 'vitest';
import { buildApp } from './app.ts';
import { createDemoLogs } from './demo.ts';
import { InMemoryLogStore } from './store/in-memory-log-store.ts';

const key = 'test-key';
const now = new Date('2027-01-25T18:00:00.000Z');

describe('createDemoLogs', () => {
  it('creates 200 logs from the last hour', () => {
    const logs = createDemoLogs(now);

    expect(logs).toHaveLength(200);
    expect(logs[0].timestamp).toBe(now.toISOString());
    const oneHourAgo = now.getTime() - 60 * 60 * 1000;
    for (const log of logs) {
      expect(Date.parse(log.timestamp)).toBeGreaterThanOrEqual(oneHourAgo);
    }
  });

  it('includes the payments incident', () => {
    const logs = createDemoLogs(now);

    const incident = logs.filter((log) => log.message === 'Payment provider timed out');

    expect(incident).toHaveLength(15);
    for (const log of incident) {
      expect(log.level).toBe('error');
      expect(log.service).toBe('payments');
    }
  });

  it('creates logs that the API accepts', async () => {
    const app = buildApp(new InMemoryLogStore(), { ingestKey: key });

    for (const log of createDemoLogs(now)) {
      const response = await app.inject({
        method: 'POST',
        url: '/logs',
        payload: log,
        headers: { authorization: `Bearer ${key}` },
      });
      expect(response.statusCode).toBe(201);
    }
  });
});
