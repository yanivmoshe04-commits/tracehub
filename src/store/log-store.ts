import type { Log } from '../log.ts';

export type LogFilters = {
  from?: string;
  to?: string;
  level?: Log['level'];
  service?: string;
  text?: string;
  limit?: number;
};

export type LogStore = {
  search(filters: LogFilters): Promise<Log[]>;
  save(log: Log): Promise<void>;
};
