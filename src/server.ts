import { buildApp } from './app.ts';
import { InMemoryLogStore } from './store/in-memory-log-store.ts';
import { join } from 'node:path';
import { createDemoLogs } from './demo.ts';

const store = new InMemoryLogStore();
const app = buildApp(store, {
  logger: true,
  webRoot: join(import.meta.dirname, '../web/dist'),
  ingestKey: process.env.INGEST_KEY,
});
const port = Number(process.env.PORT ?? 3000);

if (process.env.DEMO_MODE === 'true') {
  for (const log of createDemoLogs(new Date())) {
    await store.save(log);
  }
  app.log.info('Demo mode: added sample logs');
}

if (!process.env.INGEST_KEY) {
  app.log.warn('INGEST_KEY is not set, so POST /logs will refuse every log');
}

try {
  await app.listen({ port, host: '0.0.0.0' });
} catch (err) {
  app.log.error(err);
  process.exit(1);
}
