# TraceHub

A logs-first monitoring platform, inspired by [SigNoz](https://signoz.io).

Apps send their logs to TraceHub, which stores them in ClickHouse and lets developers search them. When something breaks, they can see what happened and why.

**Status:** work in progress. The server receives logs over HTTP, and a web page shows them in a table that you can filter by level, service and text. The results update as you type. Above the table, a chart shows the number of errors per minute over the last hour, so you can spot an incident at a glance. Logs are kept in memory for now, so they are lost when the server restarts. ClickHouse storage comes later.

## Version 1 (in progress)

- Receive logs from apps over HTTP
- Store them in ClickHouse and delete old logs automatically
- Search them on a log screen by time, level, service and text
- Handle about 3,000 logs per second at peak without losing any

## Tech stack

TypeScript, Node.js, Fastify, React and Vite. Planned: ClickHouse and PostgreSQL.

## Getting started

You need [Node.js](https://nodejs.org) 22.18 or newer (for example from nodejs.org, or with nvm) and Git.

1. Clone the repo and go into its folder:

   ```
   git clone https://github.com/yanivmoshe04-commits/tracehub.git
   cd tracehub
   ```

2. Install the dependencies:

   ```
   npm install
   ```

3. Generate 20 logs:

   ```
   node src/generate.ts --count 20
   ```

   Each log is printed as one line of JSON.

## Generating logs

| Flag              | Required     | What it does                                                                 |
| ----------------- | ------------ | ---------------------------------------------------------------------------- |
| `--count <n>`     | yes          | How many logs to create                                                      |
| `--rate <n>`      | no           | How many logs per second. Without it, logs are created as fast as possible   |
| `--bursts`        | no           | Sometimes starts an error burst: 10–30 errors in a row from the same service |
| `--url <address>` | no           | Sends each log to the TraceHub server at this address instead of printing it |
| `--key <key>`     | with `--url` | The access key the server expects (its `INGEST_KEY`)                         |

Example: 1,000 logs at 50 per second, with error bursts:

```
node src/generate.ts --count 1000 --rate 50 --bursts
```

Sending logs needs an access key. The server only accepts logs with the key from its `INGEST_KEY` environment variable, and refuses every log (401) if it isn't set. Start the server with a key of your choice:

```
INGEST_KEY=dev-key npm start
```

Then, in a second terminal, send logs with the same key:

```
node src/generate.ts --count 100 --url http://localhost:3000 --key dev-key
```

Any other app sends its logs the same way, with the header `Authorization: Bearer <key>`. Reading logs (the site, `GET /logs`) needs no key.

## Development

Useful commands. Run the checks before every commit:

```
npm test           # run the tests
npx tsc            # type check
npx tsc -p web     # type check the site
npm run dev:web    # start the site for development
DEMO_MODE=true npm start   # start the server with 200 sample logs
npm run build      # build the site, so npm start can serve it
npm run lint       # find likely mistakes
npm run format     # format the code with Prettier
```

To work on the site, run `npm start` and `npm run dev:web` in two terminals, then open http://localhost:5173. Vite passes requests for `/logs` on to the server.
