import { IS_DEV } from '@constants/config';

type LogLevel = 'log' | 'info' | 'warn' | 'error' | 'debug';

const COLORS: Record<LogLevel, string> = {
  log: '\x1b[37m', // white
  info: '\x1b[36m', // cyan
  warn: '\x1b[33m', // yellow
  error: '\x1b[31m', // red
  debug: '\x1b[35m', // magenta
};
const RESET = '\x1b[0m';

const formatTag = (level: LogLevel, tag?: string): string => {
  const ts = new Date().toISOString().substring(11, 23); // HH:mm:ss.mmm
  return `${COLORS[level]}[${ts}][${level.toUpperCase()}]${tag ? `[${tag}]` : ''}${RESET}`;
};

/**
 * Lightweight logger that is silenced in production.
 * Never log sensitive data (tokens, passwords, PII).
 *
 * Usage:
 *   Logger.info('User loaded', { id: user.id });
 *   Logger.error('API failed', error, 'AuthService');
 */
export const Logger = {
  log: (message: string, data?: unknown, tag?: string): void => {
    if (!IS_DEV) return;
    // eslint-disable-next-line no-console
    console.log(formatTag('log', tag), message, data !== undefined ? data : '');
  },
  info: (message: string, data?: unknown, tag?: string): void => {
    if (!IS_DEV) return;
    // eslint-disable-next-line no-console
    console.info(formatTag('info', tag), message, data !== undefined ? data : '');
  },
  warn: (message: string, data?: unknown, tag?: string): void => {
    if (!IS_DEV) return;
    // eslint-disable-next-line no-console
    console.warn(formatTag('warn', tag), message, data !== undefined ? data : '');
  },
  error: (message: string, error?: unknown, tag?: string): void => {
    // Always log errors, even in production (replace with Sentry in prod)
    // eslint-disable-next-line no-console
    console.error(formatTag('error', tag), message, error !== undefined ? error : '');
  },
  debug: (message: string, data?: unknown, tag?: string): void => {
    if (!IS_DEV) return;
    // eslint-disable-next-line no-console
    console.log(formatTag('debug', tag), message, data !== undefined ? data : '');
  },
};
