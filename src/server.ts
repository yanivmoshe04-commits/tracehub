import { buildApp } from './app.ts';
import { InMemoryLogStore } from './store/in-memory-log-store.ts';

const store = new InMemoryLogStore();
const app = buildApp(store, { logger: true });

try {
  await app.listen({ port: 3000 });
} catch (err) {
  app.log.error(err);
  process.exit(1);
}
