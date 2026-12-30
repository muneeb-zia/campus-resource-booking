import NextAuth, { CredentialsSignin, type DefaultSession } from 'next-auth';
import Credentials from 'next-auth/providers/credentials';
import { loginSchema } from '@/features/auth/schema';
import { login } from '@/lib/api';
import { ApiError } from '@/lib/api-error';
import { logger } from '@/lib/logger';
import type { Role } from '@/lib/types';

declare module 'next-auth' {
  interface User {
    role: Role;
    accessToken: string;
  }
  interface Session {
    user: { id: string; role: Role } & DefaultSession['user'];
  }
}
declare module '@auth/core/jwt' {
  interface JWT {
    role: Role;
    accessToken: string;
    accessTokenExpires: number;
  }
}

/** The login page reads `code` to say what went wrong. */
class LoginFailed extends CredentialsSignin {
  constructor(code: 'too_many_attempts' | 'service_unavailable') {
    super();
    this.code = code;
  }
}

/** Expiry of the API token, in milliseconds. The API verifies the signature; here only the date is read. */
function expiryOf(jwt: string): number {
  const payload = JSON.parse(Buffer.from(jwt.split('.')[1] ?? '', 'base64url').toString()) as { exp: number };
  return payload.exp * 1000;
}

export const { handlers, auth } = NextAuth({
  session: { strategy: 'jwt', maxAge: 8 * 60 * 60 },
  pages: { signIn: '/login' },
  logger: {
    // A rejected login is already logged by authorize(), so only real faults are errors.
    error: (err) => {
      if (!(err instanceof CredentialsSignin)) logger.error({ err }, 'auth error');
    },
  },
  providers: [
    Credentials({
      credentials: { username: {}, password: {} },
      async authorize(input) {
        const credentials = loginSchema.safeParse(input);
        if (!credentials.success) return null;
        try {
          const { accessToken, user } = await login(credentials.data);
          logger.info({ event: 'auth.login', userId: user.id, role: user.role }, 'login succeeded');
          return { id: String(user.id), name: user.name, role: user.role, accessToken };
        } catch (err) {
          const status = err instanceof ApiError ? err.status : 500;
          logger.warn({ event: 'auth.login_failed', status }, 'login failed');
          if (status === 401 || status === 422) return null;
          throw new LoginFailed(status === 429 ? 'too_many_attempts' : 'service_unavailable');
        }
      },
    }),
  ],
  callbacks: {
    jwt({ token, user }) {
      if (user) {
        token.role = user.role;
        token.accessToken = user.accessToken;
        token.accessTokenExpires = expiryOf(user.accessToken);
      }
      // Without a valid API token the user could not load anything, so the session ends with it.
      return Date.now() < token.accessTokenExpires ? token : null;
    },
    session({ session, token }) {
      session.user.id = token.sub ?? '';
      session.user.role = token.role;
      return session;
    },
  },
});
