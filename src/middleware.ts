import { NextResponse, type NextRequest } from 'next/server';
import { auth } from '@/auth';
import { CORRELATION_HEADER, resolveCorrelationId } from '@/lib/correlation';
import { logger } from '@/lib/logger';
import type { Role } from '@/lib/types';

const under = (path: string, root: string) => path === root || path.startsWith(`${root}/`);
const needsLogin = (path: string) => under(path, '/dashboard') || under(path, '/staff');

function respond(req: NextRequest, role?: Role): NextResponse {
  const { pathname, search } = req.nextUrl;
  const correlationId = resolveCorrelationId(req.headers.get(CORRELATION_HEADER));
  const log = logger.child({ correlationId, method: req.method, path: pathname });
  log.info('request received');

  // Passed on, so Route Handlers and Server Components log with the same id.
  const headers = new Headers(req.headers);
  headers.set(CORRELATION_HEADER, correlationId);

  let res: NextResponse;
  if (needsLogin(pathname) && !role) {
    log.info('not logged in, redirecting to /login');
    const loginUrl = new URL('/login', req.nextUrl);
    loginUrl.searchParams.set('callbackUrl', pathname + search);
    res = NextResponse.redirect(loginUrl);
  } else if (under(pathname, '/staff') && role !== 'staff') {
    log.warn({ role }, 'staff area refused');
    res = NextResponse.rewrite(new URL('/forbidden', req.nextUrl), { status: 403, request: { headers } });
  } else {
    res = NextResponse.next({ request: { headers } });
  }
  res.headers.set(CORRELATION_HEADER, correlationId);
  return res;
}

const withSession = auth((req) => respond(req, req.auth?.user.role));

// The session is read only where it is needed. Reading it also renews the cookie, which must not
// happen on /api/auth/signout.
export default function middleware(req: NextRequest) {
  return needsLogin(req.nextUrl.pathname) ? withSession(req, { params: Promise.resolve({}) }) : respond(req);
}

export const config = {
  runtime: 'nodejs', // pino and the session code need Node.js, not the Edge runtime
  matcher: ['/((?!_next/static|_next/image|icon.png|favicon.ico).*)'],
};
