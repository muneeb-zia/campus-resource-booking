import { HttpError, notFound } from '../errors.js';
import { logger } from '../logger.js';

export function notFoundHandler(req) {
  throw notFound(`Route ${req.method} ${req.path} not found`);
}

const body = (status, code, message, details) => ({ error: { status, code, message, details: details ?? [] } });

// Express recognises an error handler by its four parameters.
export function errorHandler(err, _req, res, _next) {
  if (err instanceof HttpError) {
    if (err.status !== 404) logger.warn({ status: err.status, code: err.code }, err.message);
    return res.status(err.status).json(body(err.status, err.code, err.message, err.details));
  }
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json(body(400, 'MALFORMED_JSON', 'Request body is not valid JSON'));
  }
  if (err.type === 'entity.too.large') {
    return res.status(413).json(body(413, 'BODY_TOO_LARGE', 'Request body is too large'));
  }
  logger.error({ err }, 'unhandled error');
  res.status(500).json(body(500, 'INTERNAL_ERROR', 'Something went wrong on the server'));
}
