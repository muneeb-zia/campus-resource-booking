import 'server-only';
import type { NextRequest } from 'next/server';
import { ApiError } from './api-error';
import { CORRELATION_HEADER, resolveCorrelationId } from './correlation';
import { logger, requestContext } from './logger';

type Handler<C> = (req: NextRequest, context: C) => Promise<Response>;

/**
 * Wraps a Route Handler: runs it inside the request's logging context, turns a thrown ApiError into
 * its JSON response, and writes one "request completed" line with the status and duration.
 */
export function withLog<C>(handler: Handler<C>): Handler<C> {
  return (req, context) => {
    // The middleware has already put a checked id on the request.
    const correlationId = resolveCorrelationId(req.headers.get(CORRELATION_HEADER));
    return requestContext.run({ correlationId }, async () => {
      const startedAt = performance.now();
      let res: Response;
      try {
        res = await handler(req, context);
      } catch (err) {
        if (err instanceof ApiError) {
          res = err.toResponse();
        } else {
          logger.error({ err }, 'unhandled error');
          res = new ApiError(500, 'INTERNAL_ERROR', 'Something went wrong on the server.').toResponse();
        }
      }
      logger.info(
        {
          method: req.method,
          path: req.nextUrl.pathname,
          status: res.status,
          durationMs: Math.round(performance.now() - startedAt),
        },
        'request completed',
      );
      return res;
    });
  };
}
