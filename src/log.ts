export const LEVELS = ['debug', 'info', 'warn', 'error'] as const;

export type Level = (typeof LEVELS)[number];

export type Log = {
  timestamp: string;
  level: Level;
  service: string;
  message: string;
  attributes?: Record<string, string | number | boolean>;
};
