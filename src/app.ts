import Fastify from 'fastify';
import type { Log } from './log.ts';
import type { LogFilters, LogStore } from './store/log-store.ts';
import { logSchema, searchQuerySchema } from './log-schema.ts';

export function buildApp(store: LogStore, options: { logger?: boolean } = {}) {
  const app = Fastify({ logger: options.logger ?? false });

  app.get('/health', async function () {
    return { status: 'ok' };
  });

  app.post<{ Body: Log }>(
    '/logs',
    {
      schema: {
        body: logSchema,
      },
    },
    async (request, reply) => {
      await store.save(request.body);
      return reply.status(201).send();
    },
  );

  app.get<{ Querystring: LogFilters }>(
    '/logs',
    { schema: { querystring: searchQuerySchema } },
    async (request) => {
      const logs = await store.search(request.query);
      return { logs };
    },
  );

  return app;
}
