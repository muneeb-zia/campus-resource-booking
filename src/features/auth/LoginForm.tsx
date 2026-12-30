'use client';

import { useSearchParams } from 'next/navigation';
import { getSession, signIn } from 'next-auth/react';
import { useState, type FormEvent } from 'react';
import Notice from '@/components/Notice';
import { loginSchema } from './schema';

const MESSAGES: Record<string, string> = {
  credentials: 'The username or password is wrong.',
  too_many_attempts: 'Too many failed attempts. Wait a minute, then try again.',
  service_unavailable: 'The booking service is not reachable right now. Try again in a moment.',
};

/** Only paths on this site are followed, so a crafted link cannot send the user elsewhere after login. */
export function safePath(target: string | null): string | null {
  if (!target) return null;
  try {
    const url = new URL(target, 'http://local');
    return url.origin === 'http://local' ? url.pathname + url.search : null;
  } catch {
    return null;
  }
}

export default function LoginForm() {
  const searchParams = useSearchParams();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const input = loginSchema.safeParse(Object.fromEntries(new FormData(event.currentTarget)));
    if (!input.success) return setError(input.error.issues[0]?.message ?? 'Check the form.');

    setError('');
    setBusy(true);
    try {
      const result = await signIn('credentials', { ...input.data, redirect: false });
      if (result.error) {
        setError(MESSAGES[result.code ?? 'credentials'] ?? 'Login failed. Try again.');
        return setBusy(false);
      }
      const session = await getSession();
      const home = session?.user.role === 'staff' ? '/staff' : '/dashboard';
      // A full page load, so nothing cached for a previous user is left in the browser.
      window.location.assign(safePath(searchParams.get('callbackUrl')) ?? home);
    } catch {
      setError('The site could not be reached. Check your connection and try again.');
      setBusy(false);
    }
  }

  return (
    <form method="post" onSubmit={onSubmit} noValidate className="space-y-4">
      <div className="space-y-1">
        <label htmlFor="username" className="text-sm font-medium">
          Username
        </label>
        <input id="username" name="username" autoComplete="username" autoCapitalize="none" spellCheck={false} className="field" />
      </div>
      <div className="space-y-1">
        <label htmlFor="password" className="text-sm font-medium">
          Password
        </label>
        <input id="password" name="password" type="password" autoComplete="current-password" className="field" />
      </div>
      {error && <Notice tone="danger">{error}</Notice>}
      <button type="submit" disabled={busy} className="btn btn-primary w-full">
        {busy ? 'Logging in…' : 'Log in'}
      </button>
    </form>
  );
}
