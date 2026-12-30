import { AsyncLocalStorage } from 'node:async_hooks';
import pino from 'pino';

/** Carries the correlation id of the request being served across every await. */
export const requestContext = new AsyncLocalStorage<{ correlationId: string }>();

export const logger = pino({
  level: process.env.LOG_LEVEL || 'info',
  base: { service: 'booking-web' },
  redact: ['password', 'accessToken', 'authorization', 'cookie', '*.password', '*.accessToken', '*.authorization', '*.cookie'],
  // A copy, because pino merges each line's own fields into the object returned here.
  mixin: () => ({ ...requestContext.getStore() }),
});
