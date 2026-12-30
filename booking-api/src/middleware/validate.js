import { invalid, notFound } from '../errors.js';

/** Parses input with a zod schema and returns the clean value, or throws 422 listing every bad field. */
export function parse(schema, input) {
  const result = schema.safeParse(input ?? {});
  if (result.success) return result.data;
  throw invalid(result.error.issues.map((i) => ({ field: i.path.join('.'), message: i.message })));
}

/** An id that cannot exist (abc, -1, larger than a Postgres int) is simply not found. */
export function parseId(raw, message) {
  const id = Number(raw);
  if (!/^\d+$/.test(raw) || id < 1 || id > 2147483647) throw notFound(message);
  return id;
}
