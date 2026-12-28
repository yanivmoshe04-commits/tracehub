import { describe, it, expect } from 'vitest';
import { buildApp } from './app.ts';
import { InMemoryLogStore } from './store/in-memory-log-store.ts';
import { join } from 'node:path';
import type { ErrorBucket } from './store/log-store.ts';

const key = 'test-key';

describe('POST /logs', () => {
  it('saves the log and returns 201', async () => {
    const store = new InMemoryLogStore();
    const app = buildApp(store, { ingestKey: key });

    const response = await app.inject({
      headers: { authorization: `Bearer ${key}` },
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

  it('returns 400 when timestamp is missing', async () => {
    const store = new InMemoryLogStore();
    const app = buildApp(store, { ingestKey: key });

    const response = await app.inject({
      headers: { authorization: `Bearer ${key}` },
      method: 'POST',
      url: '/logs',
      payload: {
        level: 'error',
        service: 'payments',
        message: 'Card declined',
      },
    });

    expect(response.statusCode).toBe(400);
    expect(await store.search({})).toHaveLength(0);
  });

  it('returns 400 for an unknown level', async () => {
    const store = new InMemoryLogStore();
    const app = buildApp(store, { ingestKey: key });

    const response = await app.inject({
      headers: { authorization: `Bearer ${key}` },
      method: 'POST',
      url: '/logs',
      payload: {
        timestamp: '2026-12-13T14:00:00.000Z',
        level: 'fatal',
        service: 'payments',
        message: 'Card declined',
      },
    });

    expect(response.statusCode).toBe(400);
    expect(await store.search({})).toHaveLength(0);
  });

  it('saves attributes that are text, numbers or booleans', async () => {
    const store = new InMemoryLogStore();
    const app = buildApp(store, { ingestKey: key });
    const attributes = { orderId: '123', durationMs: 45, retried: true };

    const response = await app.inject({
      headers: { authorization: `Bearer ${key}` },
      method: 'POST',
      url: '/logs',
      payload: {
        timestamp: '2026-12-13T14:00:00.000Z',
        level: 'error',
        service: 'payments',
        message: 'Card declined',
        attributes,
      },
    });

    expect(response.statusCode).toBe(201);
    const saved = await store.search({});
    expect(saved[0].attributes).toEqual(attributes);
  });

  it('returns 400 when an attribute is an object', async () => {
    const store = new InMemoryLogStore();
    const app = buildApp(store, { ingestKey: key });

    const response = await app.inject({
      headers: { authorization: `Bearer ${key}` },
      method: 'POST',
      url: '/logs',
      payload: {
        timestamp: '2026-12-13T14:00:00.000Z',
        level: 'error',
        service: 'payments',
        message: 'Card declined',
        attributes: { user: { id: 1 } },
      },
    });

    expect(response.statusCode).toBe(400);
    expect(await store.search({})).toHaveLength(0);
  });
});

describe('GET /logs', () => {
  it('returns logs filtered by level', async () => {
    const store = new InMemoryLogStore();
    const app = buildApp(store);
    await store.save({
      timestamp: '2026-12-14T10:00:00.000Z',
      level: 'info',
      service: 'payments',
      message: 'Payment received',
    });
    await store.save({
      timestamp: '2026-12-14T11:00:00.000Z',
      level: 'error',
      service: 'payments',
      message: 'Card declined',
    });

    const response = await app.inject({ method: 'GET', url: '/logs?level=error' });

    expect(response.statusCode).toBe(200);
    const body = response.json();
    expect(body.logs).toHaveLength(1);
    expect(body.logs[0].message).toBe('Card declined');
  });
});

describe('GET /', () => {
  it('serves the site from webRoot', async () => {
    const store = new InMemoryLogStore();
    const app = buildApp(store, { webRoot: join(import.meta.dirname, '../web') });

    const response = await app.inject({ method: 'GET', url: '/' });

    expect(response.statusCode).toBe(200);
    expect(response.body).toContain('<title>TraceHub</title>');
  });
});

describe('GET /logs/errors-over-time', () => {
  it('returns 60 buckets with the saved error counted', async () => {
    const store = new InMemoryLogStore();
    const app = buildApp(store);

    await store.save({
      timestamp: new Date().toISOString(),
      level: 'error',
      service: 'payments',
      message: 'Card declined',
    });

    const response = await app.inject({ method: 'GET', url: '/logs/errors-over-time' });

    const { buckets } = response.json<{ buckets: ErrorBucket[] }>();

    expect(response.statusCode).toBe(200);
    expect(buckets).toHaveLength(60);
    expect(buckets.reduce((sum, b) => sum + b.count, 0)).toBe(1);
  });
});

describe('POST /logs access key', () => {
  it('returns 401 without a key', async () => {
    const store = new InMemoryLogStore();
    const app = buildApp(store, { ingestKey: key });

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

    expect(response.statusCode).toBe(401);
    const saved = await store.search({});
    expect(saved).toHaveLength(0);
  });

  it('returns 401 with a wrong key', async () => {
    const store = new InMemoryLogStore();
    const app = buildApp(store, { ingestKey: key });

    const response = await app.inject({
      headers: { authorization: 'Bearer wrong-key' },
      method: 'POST',
      url: '/logs',
      payload: {
        timestamp: '2026-12-13T14:00:00.000Z',
        level: 'error',
        service: 'payments',
        message: 'Card declined',
      },
    });

    expect(response.statusCode).toBe(401);
    const saved = await store.search({});
    expect(saved).toHaveLength(0);
  });

  it('returns 401 when the server has no key set', async () => {
    const store = new InMemoryLogStore();
    const app = buildApp(store);

    const response = await app.inject({
      headers: { authorization: `Bearer ${key}` },
      method: 'POST',
      url: '/logs',
      payload: {
        timestamp: '2026-12-13T14:00:00.000Z',
        level: 'error',
        service: 'payments',
        message: 'Card declined',
      },
    });

    expect(response.statusCode).toBe(401);
    const saved = await store.search({});
    expect(saved).toHaveLength(0);
  });
});
