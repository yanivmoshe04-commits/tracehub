import type { ErrorBucket, LogFilters, LogStore } from './log-store.ts';
import type { Log } from '../log.ts';

// Timestamps can use different time zones, so compare moments in time, not text.
function toMs(timestamp: string): number {
  return Date.parse(timestamp);
}

export class InMemoryLogStore implements LogStore {
  private logs: Log[] = [];

  async save(log: Log): Promise<void> {
    this.logs.push(log);
  }

  async search(filters: LogFilters): Promise<Log[]> {
    let result = this.logs;
    const { from, to, level, service, text, limit } = filters;
    if (from) {
      result = result.filter((log) => toMs(log.timestamp) >= toMs(from));
    }
    if (to) {
      result = result.filter((log) => toMs(log.timestamp) <= toMs(to));
    }
    if (level) {
      result = result.filter((log) => log.level === level);
    }
    if (service) {
      const needleService = service.toLowerCase();
      result = result.filter((log) => log.service.toLowerCase().includes(needleService));
    }
    if (text) {
      const needleText = text.toLowerCase();
      result = result.filter((log) => log.message.toLowerCase().includes(needleText));
    }

    result = [...result].sort((a, b) => toMs(b.timestamp) - toMs(a.timestamp));

    if (limit) {
      result = result.slice(0, limit);
    }
    return result;
  }

  async countErrorsPerMinute(now: Date, minutes: number): Promise<ErrorBucket[]> {
    const end = Math.floor(now.getTime() / 60_000) * 60_000 + 60_000;
    const start = end - minutes * 60_000;
    const buckets: ErrorBucket[] = [];
    for (let i = 0; i < minutes; i++) {
      buckets.push({ time: new Date(start + i * 60_000).toISOString(), count: 0 });
    }
    for (const log of this.logs) {
      if (log.level !== 'error') {
        continue;
      }
      const index = Math.floor((toMs(log.timestamp) - start) / 60_000);
      if (index < 0 || index >= minutes) {
        continue;
      }
      buckets[index].count++;
    }
    return buckets;
  }
}
