import { AsyncLocalStorage } from 'node:async_hooks';
import pino from 'pino';

/** Holds { correlationId } for the request being served, so services can log it without receiving req. */
export const als = new AsyncLocalStorage();

export const logger = pino({
  level: process.env.LOG_LEVEL || 'info',
  base: { service: 'booking-api' },
  redact: ['password', 'accessToken', 'authorization', '*.password', '*.accessToken', '*.authorization'],
  // A copy, because pino merges each line's own fields into the object returned here.
  mixin: () => ({ ...als.getStore() }),
});
