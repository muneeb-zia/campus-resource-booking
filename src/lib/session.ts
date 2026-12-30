import 'server-only';
import { getToken } from 'next-auth/jwt';
import { auth } from '@/auth';
import { ApiError } from './api-error';
import type { Role } from './types';

/**
 * The server-side role check. Route Handlers and Server Components call it themselves, so a request
 * that somehow gets past the middleware is still refused. Throws ApiError 401 or 403.
 *
 * It also returns the API access token. That token stays in the encrypted, httpOnly session cookie:
 * it is deliberately not part of the session object, which the browser can read.
 */
export async function requireRole(role: Role, headers: Headers): Promise<{ token: string; name: string }> {
  const session = await auth();
  if (!session?.user) throw new ApiError(401, 'UNAUTHORIZED', 'Your session has ended. Sign in again.');
  if (session.user.role !== role) throw new ApiError(403, 'FORBIDDEN', `Only ${role} accounts can do this.`);

  const jwt = await getToken({
    req: { headers },
    secret: process.env.AUTH_SECRET,
    // Auth.js adds this prefix to the cookie name on HTTPS.
    secureCookie: headers.get('cookie')?.includes('__Secure-authjs.session-token') ?? false,
  });
  if (!jwt?.accessToken) throw new ApiError(401, 'UNAUTHORIZED', 'Your session has ended. Sign in again.');
  return { token: jwt.accessToken, name: session.user.name ?? '' };
}
