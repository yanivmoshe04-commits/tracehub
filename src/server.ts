import { buildApp } from './app.ts';
import { InMemoryLogStore } from './store/in-memory-log-store.ts';
import { join } from 'node:path';

const store = new InMemoryLogStore();
const app = buildApp(store, { logger: true, webRoot: join(import.meta.dirname, '../web/dist') });
const port = Number(process.env.PORT ?? 3000);

try {
  await app.listen({ port, host: '0.0.0.0' });
} catch (err) {
  app.log.error(err);
  process.exit(1);
}
