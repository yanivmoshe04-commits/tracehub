import type { LogFilters, LogStore } from './log-store.ts';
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
      result = result.filter((log) => log.service === service);
    }
    if (text) {
      result = result.filter((log) => log.message.includes(text));
    }

    result = [...result].sort((a, b) => toMs(b.timestamp) - toMs(a.timestamp));

    if (limit) {
      result = result.slice(0, limit);
    }
    return result;
  }
}
