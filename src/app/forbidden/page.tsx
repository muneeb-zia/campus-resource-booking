import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = { title: 'Staff only', robots: { index: false } };

export default function ForbiddenPage() {
  return (
    <div className="max-w-prose py-10">
      <p className="font-mono text-sm text-muted">403</p>
      <h1 className="mt-1 text-3xl font-semibold tracking-tight">This area is for lab staff</h1>
      <p className="mt-3 text-muted">You are logged in with a student account. Your own loans are on your dashboard.</p>
      <Link href="/dashboard" className="btn btn-primary mt-6">
        See my loans
      </Link>
    </div>
  );
}
