import 'server-only';
import { ApiError } from './api-error';
import { CORRELATION_HEADER } from './correlation';
import { logger, requestContext } from './logger';
import type { Booking, BookingStatus, Resource, ResourcePage, Role } from './types';

type Options = {
  method?: 'GET' | 'POST' | 'PATCH';
  body?: unknown;
  token?: string;
  /** Only Server Components pass this. Route Handlers get it from the logging context. */
  correlationId?: string;
  /** Seconds to cache the answer (ISR). Without it the request is never cached. */
  revalidate?: number;
  timeoutMs?: number;
};

export function apiUrl(path: string): string {
  const base = process.env.API_URL;
  if (!base) throw new Error('API_URL is not set. See .env.example.');
  return base.replace(/\/+$/, '') + path;
}

/** The only place that talks to the booking API. Every non-2xx answer becomes an ApiError. */
async function apiFetch<T>(path: string, options: Options = {}): Promise<T> {
  const { method = 'GET', body, token, revalidate, timeoutMs = 10_000 } = options;
  const correlationId = options.correlationId ?? requestContext.getStore()?.correlationId;
  const line = { ...(correlationId && { correlationId }), apiMethod: method, apiPath: path.split('?')[0] };
  const startedAt = performance.now();

  let res: Response;
  try {
    res = await fetch(apiUrl(path), {
      method,
      headers: {
        ...(body !== undefined && { 'Content-Type': 'application/json' }),
        ...(token && { Authorization: `Bearer ${token}` }),
        ...(correlationId && { [CORRELATION_HEADER]: correlationId }),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(timeoutMs),
      ...(revalidate === undefined ? { cache: 'no-store' } : { next: { revalidate } }),
    });
  } catch (err) {
    logger.error({ ...line, err }, 'booking api unreachable');
    throw new ApiError(503, 'API_UNREACHABLE', 'The booking service is not reachable right now. Try again in a moment.');
  }

  logger.info({ ...line, apiStatus: res.status, durationMs: Math.round(performance.now() - startedAt) }, 'booking api call');
  if (!res.ok) throw await ApiError.from(res);
  return res.json() as Promise<T>;
}

type Login = { accessToken: string; user: { id: number; username: string; name: string; role: Role } };

export const login = (credentials: { username: string; password: string }) =>
  apiFetch<Login>('/api/v1/auth/login', { method: 'POST', body: credentials });

export function listResources(
  { page = 1, limit = 100, q = '' }: { page?: number; limit?: number; q?: string },
  options?: Pick<Options, 'correlationId' | 'revalidate'>,
) {
  const query = new URLSearchParams({ page: String(page), limit: String(limit), ...(q && { q }) });
  return apiFetch<ResourcePage>(`/api/v1/resources?${query}`, options);
}

/** null when the API answers 404. */
export async function getResource(id: string, options: Pick<Options, 'revalidate'>): Promise<Resource | null> {
  try {
    return (await apiFetch<{ data: Resource }>(`/api/v1/resources/${encodeURIComponent(id)}`, options)).data;
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) return null;
    throw err;
  }
}

export const createBooking = (body: unknown, token: string) =>
  apiFetch<{ data: Booking }>('/api/v1/bookings', { method: 'POST', body, token });

export const listMyBookings = (token: string) => apiFetch<{ data: Booking[] }>('/api/v1/bookings/mine', { token });

export const listAllBookings = (token: string, status: BookingStatus | undefined, correlationId?: string) =>
  apiFetch<{ data: Booking[] }>(`/api/v1/bookings${status ? `?status=${status}` : ''}`, { token, correlationId });

export const changeBookingStatus = (id: string, body: unknown, token: string) =>
  apiFetch<{ data: Booking }>(`/api/v1/bookings/${encodeURIComponent(id)}/status`, { method: 'PATCH', body, token });

/** Reachable and able to serve: the API's own health check includes its database. */
export async function isApiUp(): Promise<boolean> {
  try {
    await apiFetch('/health', { timeoutMs: 6000 });
    return true;
  } catch (err) {
    if (err instanceof ApiError) return false;
    throw err;
  }
}
