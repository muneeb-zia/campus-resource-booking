export const CORRELATION_HEADER = 'x-correlation-id';

// The id is copied into every log line, so a caller may only supply a short, plain one.
const SAFE = /^[A-Za-z0-9._-]{1,64}$/;

export function resolveCorrelationId(incoming: string | null): string {
  return incoming && SAFE.test(incoming) ? incoming : `web-${crypto.randomUUID()}`;
}
