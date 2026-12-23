import type { Log } from './log.ts';

const services = ['checkout-api', 'auth-service', 'payments'];
const messages: Record<Log['level'], string[]> = {
  debug: ['Cache hit for user profile', 'Loaded 24 products from cache', 'Session token refreshed'],
  info: ['User logged in', 'User logged out', 'Order created', 'Confirmation email sent'],
  warn: [
    'Slow response from payment provider',
    'Retrying request to inventory service',
    'Cart is close to item limit',
  ],
  error: ['Payment declined', 'Lost connection to database', 'Failed to send confirmation email'],
};

const levels: Log['level'][] = ['debug', 'debug', 'info', 'info', 'info', 'info', 'warn', 'error'];

function pickRandom<T>(items: T[]): T {
  return items[Math.floor(Math.random() * items.length)];
}

export function createDemoLogs(now: Date): Log[] {
  const logs: Log[] = [];
  const stepMs = 18_000;

  for (let i = 0; i < 200; i++) {
    const timestamp = new Date(now.getTime() - i * stepMs).toISOString();

    // The incident: logs 60 to 74 are payment errors, about 20 minutes ago.
    if (i >= 60 && i < 75) {
      logs.push({
        timestamp,
        level: 'error',
        service: 'payments',
        message: 'Payment provider timed out',
      });
      continue;
    }

    const level = pickRandom(levels);
    logs.push({
      timestamp,
      level,
      service: pickRandom(services),
      message: pickRandom(messages[level]),
    });
  }

  return logs;
}
