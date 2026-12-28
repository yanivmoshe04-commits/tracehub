# TraceHub architecture

One Node.js server does two jobs: it is the API that receives and searches logs, and it serves the React site that shows them.

```
App or generator ──POST /logs──▶ ┐
                                 │  Fastify server ──▶ LogStore (in memory now, ClickHouse later)
Browser (React site) ──GET────▶  ┘
```

## Layers

| Layer      | Where               | Its job                                                                            |
| ---------- | ------------------- | ---------------------------------------------------------------------------------- |
| Routes     | `src/app.ts`        | Handle HTTP: take the request in, call the store, send the response with a status. |
| Validation | `src/log-schema.ts` | JSON schemas. Fastify checks each request against them before the route code runs. |
| LogStore   | `src/store/`        | Stores logs, searches them and counts them.                                        |
| Site       | `web/`              | The React page: a table of logs with filters, and a chart of errors over time.     |

There is no separate "service" layer. The routes are short enough to call the store directly.

## Requests

### Receiving a log (`POST /logs`)

1. An `onRequest` hook checks the access key, before the body is even read. The sender must send `Authorization: Bearer <key>`, where the key is the server's `INGEST_KEY`. If the header is missing or wrong, or the server has no key set, it stops and returns **401 Unauthorized**. The key is compared in constant time (both sides are hashed with SHA-256, then compared with `timingSafeEqual`), so the time a check takes doesn't reveal how much of a guess was right.
2. Fastify checks the body against `logSchema`. If it is invalid (for example, no `timestamp` or an unknown `level`), it stops and returns **400 Bad Request** with a message saying what is wrong.
3. The route calls `store.save(log)`.
4. The route returns **201 Created**.

Reading (`GET /logs`, the chart and the site) needs no key, so the demo can be opened by anyone.

### Searching logs (`GET /logs`)

1. Fastify checks the query against `searchQuerySchema`, and fills in `limit` (default 100) if it is missing.
2. The route calls `store.search(filters)`. The store filters by time, level, service (part of the name, any letter case) and text (any letter case), and sorts newest first.
3. The route returns `{ logs }`.

### Errors over time (`GET /logs/errors-over-time`)

1. The route calls `store.countErrorsPerMinute(new Date(), 60)`.
2. The store returns one bucket per whole minute of the last hour, oldest first. Minutes with no errors have a count of 0, so the chart has no gaps.
3. The route returns `{ buckets }`.

## LogStore

`LogStore` is an interface: it lists what any log storage must be able to do, without saying how.

```ts
type LogStore = {
  save(log: Log): Promise<void>;
  search(filters: LogFilters): Promise<Log[]>;
  countErrorsPerMinute(now: Date, minutes: number): Promise<ErrorBucket[]>;
};
```

The routes depend on this interface, not on a specific database. `buildApp(store)` takes the store as a parameter, so only `src/server.ts` decides which one is used:

- `InMemoryLogStore` keeps logs in an array. Used now and in tests.
- `ClickHouseLogStore` will keep logs in ClickHouse. Searching and counting will become SQL queries (counting is a `GROUP BY` minute). Comes later.

Switching from one to the other changes one line in `src/server.ts`. The routes, the schemas and the site do not change.

## The site

- `web/App.tsx` loads `/logs` when the page opens and again whenever a filter changes, and shows the results in a table. It waits 300 ms after the last change before it sends the request (debouncing), and ignores answers to searches that are already outdated.
- `web/ErrorsChart.tsx` loads `/logs/errors-over-time` once, and draws one bar per minute with plain CSS. Each bar's height is its count compared to the largest count.
- In development, Vite serves the site on port 5173 and passes `/logs` requests on to the API on port 3000.
- In production, `npm run build` builds the site into `web/dist`, and Fastify serves those files (the `webRoot` option of `buildApp`). Vite puts a hash of each file's content in its name (for example `index--DaAWH7V.js`), so the files in `assets/` are sent with `cache-control: public, max-age=31536000, immutable`: the browser keeps them for a year and doesn't ask again. `index.html` keeps the default (`max-age=0`), so the browser checks it on every visit and picks up new file names after a deploy.

## Demo mode

Logs are kept in memory, and Render's free plan sleeps after 15 idle minutes, so they would be lost. When `DEMO_MODE=true`, `src/server.ts` saves 200 sample logs from `createDemoLogs(now)` before it starts listening: logs from the last hour, with a payments incident about 20 minutes ago. They are saved straight to the store, not over HTTP, so they need no access key.

## Testing

- **Store tests** call the store's methods directly.
- **Route tests** use `app.inject()`, which sends a fake HTTP request to the app without opening a port.
- **Site tests** render a component in a fake browser (happy-dom) and replace `fetch` with a fake one, so they need no running server.

Server tests use `InMemoryLogStore`:

- They run fast and need no database running.
- Each test creates its own empty store, so tests don't affect each other.
- It is easy to check exactly what was saved.
