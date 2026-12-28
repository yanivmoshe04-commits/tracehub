import Fastify from 'fastify';
import type { Log } from './log.ts';
import type { LogFilters, LogStore } from './store/log-store.ts';
import { logSchema, searchQuerySchema } from './log-schema.ts';
import fastifyStatic from '@fastify/static';
import { createHash, timingSafeEqual } from 'node:crypto';

function sameSecret(a: string, b: string): boolean {
  const hashA = createHash('sha256').update(a).digest();
  const hashB = createHash('sha256').update(b).digest();

  return timingSafeEqual(hashA, hashB);
}

export function buildApp(
  store: LogStore,
  options: { logger?: boolean; webRoot?: string; ingestKey?: string } = {},
) {
  const app = Fastify({
    logger: options.logger ?? false,
    // An attribute value can be one of several types, and the validator warns about that by default.
    ajv: { customOptions: { allowUnionTypes: true } },
  });

  if (options.webRoot) {
    app.register(fastifyStatic, {
      root: options.webRoot,
      setHeaders: (reply, path) => {
        if (path.includes('/assets/')) {
          reply.header('cache-control', 'public, max-age=31536000, immutable');
        }
      },
    });
  }

  app.get('/health', async function () {
    return { status: 'ok' };
  });

  app.post<{ Body: Log }>(
    '/logs',
    {
      onRequest: async (request, reply) => {
        const header = request.headers.authorization;
        if (!options.ingestKey || !sameSecret(header ?? '', `Bearer ${options.ingestKey}`)) {
          return reply.status(401).send({ error: 'Missing or wrong access key' });
        }
      },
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
