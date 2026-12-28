import { createRandomLog, pickBurst, createErrorLog } from './generator.ts';
import type { Log } from './log.ts';

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

let url: string | undefined;
const urlIndex = process.argv.indexOf('--url');
if (urlIndex !== -1) {
  url = process.argv[urlIndex + 1];
  if (!url) {
    console.error('Please provide a valid URL after --url');
    process.exit(1);
  }
}

let key: string | undefined;
const keyIndex = process.argv.indexOf('--key');
if (keyIndex !== -1) {
  key = process.argv[keyIndex + 1];
}
if (url && !key) {
  console.error('Please provide the access key with --key <key> when using --url');
  process.exit(1);
}

async function sendLog(url: string, log: Log, key: string): Promise<void> {
  const response = await fetch(`${url}/logs`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${key}` },
    body: JSON.stringify(log),
  });

  if (!response.ok) {
    console.error(`Server answered ${response.status}`);
  }
}

const countIndex = process.argv.indexOf('--count');
if (countIndex === -1) {
  console.error('Please provide a count using --count <number>');
  process.exit(1);
}
const countText = process.argv[countIndex + 1];
const count = parseInt(countText, 10);
if (Number.isNaN(count) || count <= 0) {
  console.error('Please provide a valid positive number for count');
  process.exit(1);
}

let delayMs = 0;
const rateIndex = process.argv.indexOf('--rate');
if (rateIndex !== -1) {
  const rateText = process.argv[rateIndex + 1];
  const rate = parseInt(rateText, 10);
  if (Number.isNaN(rate) || rate <= 0) {
    console.error('Please provide a valid positive number for rate');
    process.exit(1);
  }
  delayMs = 1000 / rate;
}

const burstsEnabled = process.argv.includes('--bursts');

let burstRemaining = 0;
let currentBurst = pickBurst();

for (let i = 0; i < count; i++) {
  let log: Log;
  if (burstsEnabled && burstRemaining === 0 && Math.random() < 1 / 200) {
    currentBurst = pickBurst();
    burstRemaining = Math.floor(Math.random() * 21) + 10;
  }
  if (burstRemaining > 0) {
    log = createErrorLog(currentBurst.message, currentBurst.service);
    burstRemaining--;
  } else {
    log = createRandomLog();
  }
  if (url && key) {
    try {
      await sendLog(url, log, key);
    } catch {
      console.error('Failed to send log to server at', url);
      process.exit(1);
    }
  } else {
    console.log(JSON.stringify(log));
  }
  await sleep(delayMs);
}
