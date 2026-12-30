import { randomUUID } from 'node:crypto';
import { als, logger } from '../logger.js';

// The id is copied into every log line, so only a strict format is accepted from the caller.
const SAFE = /^[A-Za-z0-9._-]{1,64}$/;

export function correlation(req, res, next) {
  const incoming = req.get('x-correlation-id');
  const correlationId = incoming && SAFE.test(incoming) ? incoming : `req-${randomUUID()}`;
  const startedAt = performance.now();
  res.set('x-correlation-id', correlationId);

  als.run({ correlationId }, () => {
    const path = req.originalUrl.split('?')[0];
    logger.info({ method: req.method, path }, 'request received');
    res.on('finish', () => {
      logger.info(
        { method: req.method, path, status: res.statusCode, durationMs: Math.round(performance.now() - startedAt) },
        'request completed',
      );
    });
    next();
  });
}
