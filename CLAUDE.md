# TraceHub

A logs-first monitoring platform inspired by SigNoz. A learning and portfolio project.

## How to help me (I'm learning)

- Talk to me in English.
- Before a new task, explain in simple words what problem it solves and why. Only then move to code or commands. Don't rush ahead.
- I write the code. Don't create or edit files unless I explicitly ask.
- Give hints and direction first. Show full code only when I ask for it.
- Go one step at a time. When a step is done, give a short recap of what we built and why, then move to the next step.
- Point out mistakes and risks in my code directly. Be friendly, but don't sugarcoat.
- For important decisions, show the options and trade-offs, and let me choose.
- Put code, commands and variable names in code blocks, on their own lines.
- You may read any file and run the checks below without asking. I run git commands myself: never commit, push or merge.

## Current state (updated 28 Dec 2026)

- Done: `POST /logs` with JSON Schema validation, `GET /logs` with filters, the fake-log generator (it can send to the server with `--url`), tests, CI, the deployment to Render (TRA-29), the React + Vite setup (TRA-26), Fastify serving the built site (TRA-30), the log table (TRA-27), tests for the site, level, service and text filters on the site (TRA-28), demo mode (TRA-31), the dark design for the log page (TRA-33), the "errors over time" chart (TRA-34), a cleanup before the demo (TRA-35), one shared list of log levels (TRA-36), search as you type, with debouncing (TRA-37), an access key for sending logs (TRA-38), and browser caching for the site's files (TRA-39).
- Next: practice the demo. After the demo, ClickHouse.
- Club demo: 25 Jan 2027. It must be online, not local.
- Course submission: 2 Jul 2027.
- Later: ClickHouse (Mar–Apr 2027), deleting old logs, and a load test (about 3,000 logs per second).

## Deployment plan

- Render, free plan. One web service serves both the API and the React site.
- Render deploys automatically on every merge to main, after the CI checks pass.
- The server must listen on host `0.0.0.0` and on the port from the `PORT` environment variable.
- The free plan sleeps after 15 idle minutes, and logs are kept in memory. So in Render, `DEMO_MODE=true` makes the server add 200 sample logs from the last hour when it starts.
- Render has `INGEST_KEY` set to a long random secret. Only senders with this key can add logs. It is never written in the code or in Git.
- Render's Build Command is `npm ci && npm run build`. `web/dist` is not in Git, so Render builds the site on every deploy.

## Stack and code rules

- TypeScript (strict), run directly by Node.js with no build step. Node 22.18 or newer. I use Node 26 locally, and CI uses 22. Runs inside WSL (Ubuntu).
- Relative imports end in `.ts`, not `.js`.
- Type-only imports use `import type`.
- `erasableSyntaxOnly` is on, so no `enum`, `namespace` or constructor parameter properties.
- Use async/await, not `.then()` chains.
- Fastify 5 for the server. Vitest for tests. ESLint and Prettier (single quotes, line width 100).
- TypeScript is pinned to `~6.0.0`, because typescript-eslint needs a version below 6.1. Don't upgrade it, don't upgrade npm to a new major version, and don't add dependencies without asking.

## Structure

- `src/app.ts`: `buildApp(store, options)` creates the Fastify app and its routes. The store is passed in, so tests can use their own. If `options.webRoot` is set, it also serves the site from that folder. Files in `assets/` have a hash of their content in their name, so they are cached for a year (`immutable`). `index.html` is not, so a new deploy shows up right away. `options.ingestKey` is the access key for `POST /logs`: without it, every log is refused.
- `src/server.ts`: the entry point. Creates an `InMemoryLogStore`, adds the demo logs if `DEMO_MODE` is `true`, passes `INGEST_KEY` to the app (and warns if it's missing), and starts the server on host `0.0.0.0`, on the port from `PORT` (default 3000).
- `src/demo.ts`: `createDemoLogs(now)` creates 200 realistic logs from the hour before `now`, with a payments incident about 20 minutes ago.
- `src/log.ts`: `LEVELS`, the one list of log levels, the `Level` type built from it, and the `Log` type. The schemas, the generator and the site's Level dropdown all use `LEVELS`, so a new level is added in one place.
- `src/log-schema.ts`: the JSON schemas for a log and for search filters.
- `src/store/log-store.ts`: the `LogStore` interface (`save`, `search`, `countErrorsPerMinute`), `LogFilters` and `ErrorBucket`.
- `src/store/in-memory-log-store.ts`: keeps logs in an array, and returns search results newest first.
- `src/generator.ts` and `src/generate.ts`: the fake-log generator and its command-line script.
- `docs/architecture.md`: request flow, layers and testing.
- `web/`: the React site, built with Vite. It has its own `tsconfig.json` and shares the root `package.json`. `App.tsx` loads logs from `/logs` and shows them in a table, with filters for level, service and text. The results update as the user types, 300 ms after the last change (debouncing), and answers to outdated searches are ignored. `ErrorsChart.tsx` loads `/logs/errors-over-time` once and draws one bar per minute, in plain CSS. `styles.css` holds all styles, written in plain CSS, with the colors as CSS variables in `:root`. In development, Vite passes `/logs` on to the API on port 3000 (`vite.config.ts`).

## API

- `GET /health` returns `{ status: 'ok' }`.
- `POST /logs` needs the header `Authorization: Bearer <INGEST_KEY>`. Without the right key it returns 401, before the body is checked. The key is compared with a constant-time check (SHA-256 hashes and `timingSafeEqual`). Otherwise it returns 201 when saved, or 400 when the log is invalid. Required: `timestamp` (ISO), `level` (debug, info, warn or error), `service`, `message`. Optional: `attributes`.
- `GET /logs` takes the optional filters `from`, `to`, `level`, `service` (part of the name, any letter case), `text` (any letter case) and `limit` (default 100, max 1000). It returns `{ logs }`, newest first.
- `GET /logs/errors-over-time` returns `{ buckets }`: the number of error logs in each of the last 60 minutes, oldest first. Empty minutes have a count of 0.

## Tests

- Test files sit next to the file they test: `<name>.test.ts`.
- Test through the public API, with `app.inject()` or the store's methods. Never read private fields.
- Each test creates its own fresh `InMemoryLogStore`.
- Tests that send logs create the app with `{ ingestKey: key }` and send `authorization: Bearer ${key}`. Reading routes need no key.
- Don't assert exact random values.
- Site tests (`web/*.test.tsx`) start with `// @vitest-environment happy-dom`, which gives them a fake browser. They use React Testing Library to render a component and find text on the page.
- Site tests replace `fetch` with a fake one (`vi.stubGlobal`), so they don't need a running server. Look for text that only appears when the case works, not "Loading logs…".

## Commands

```
INGEST_KEY=dev-key npm start                      # start the server on port 3000; senders need this key
DEMO_MODE=true npm start                          # start the server with 200 sample logs
node src/generate.ts --count 20                   # print 20 fake logs
node src/generate.ts --count 20 --url http://localhost:3000 --key dev-key   # send them to the server
npm test
npm run lint
npx tsc
npx tsc -p web                                    # type check the site
npm run dev:web                                   # start the site on port 5173 (run npm start too)
npm run build                                     # build the site into web/dist
npm run format
npx prettier --check .
```

Before every commit, run the same checks CI runs: lint, `npx tsc`, `npx tsc -p web`, `npm test` and `npx prettier --check .`.

## Git and PRs

- Never commit to main. It's protected: changes go through a PR, and the CI check must pass.
- Tasks live in Linear (team TraceHub, ids TRA-n). The branch name comes from Linear: `yanivmoshe04/tra-<n>-<title>`.
- One thing per PR, under about 1,000 lines and 20 files.
- The PR description says what changed and how to test it.
- After a merge: `git switch main`, `git pull`, `git branch -d <branch>`.
