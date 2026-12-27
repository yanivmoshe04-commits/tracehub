import Fastify from 'fastify';
import type { Log } from './log.ts';
import type { LogFilters, LogStore } from './store/log-store.ts';
import { logSchema, searchQuerySchema } from './log-schema.ts';
import fastifyStatic from '@fastify/static';

export function buildApp(store: LogStore, options: { logger?: boolean; webRoot?: string } = {}) {
  const app = Fastify({
    logger: options.logger ?? false,
    // An attribute value can be one of several types, and the validator warns about that by default.
    ajv: { customOptions: { allowUnionTypes: true } },
  });

  if (options.webRoot) {
    app.register(fastifyStatic, { root: options.webRoot });
  }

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

  app.get('/logs/errors-over-time', async () => {
    const buckets = await store.countErrorsPerMinute(new Date(), 60);
    return { buckets };
  });

  return app;
}
