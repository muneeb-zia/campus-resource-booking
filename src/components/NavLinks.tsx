'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { signOut, useSession } from 'next-auth/react';

/**
 * A Client Component because it reads the URL and the session. Reading the session here, and not in
 * the layout, is what lets the landing and equipment pages stay static.
 */
export default function NavLinks() {
  const path = usePathname();
  const { data: session, status } = useSession();
  const role = session?.user.role;

  const links = [
    { href: '/resources', label: 'Equipment' },
    ...(role === 'staff' ? [{ href: '/staff', label: 'All loans' }] : [{ href: '/dashboard', label: 'My loans' }]),
  ];

  return (
    <>
      <nav aria-label="Main" className="order-last -mx-3 flex w-full gap-1 sm:order-none sm:mx-0 sm:w-auto">
        {links.map(({ href, label }) => {
          const current = path === href || path.startsWith(`${href}/`);
          return (
            <Link
              key={href}
              href={href}
              aria-current={current ? 'page' : undefined}
              className={`flex min-h-10 items-center rounded-md px-3 text-sm hover:bg-paper ${current ? 'bg-brand-soft font-semibold text-brand-dark' : ''}`}
            >
              {label}
            </Link>
          );
        })}
      </nav>
      <div className="ml-auto flex min-h-10 items-center gap-3 text-sm">
        {status === 'authenticated' && (
          <>
            <span className="hidden text-muted sm:inline">
              {session.user.name} <span className="font-mono text-xs">({role})</span>
            </span>
            <button type="button" className="btn" onClick={() => signOut({ redirectTo: '/' })}>
              Log out
            </button>
          </>
        )}
        {status === 'unauthenticated' && path !== '/login' && (
          <Link href="/login" className="btn">
            Log in
          </Link>
        )}
      </div>
    </>
  );
}
