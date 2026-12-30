import type { Metadata } from 'next';
import { headers } from 'next/headers';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Suspense } from 'react';
import Notice from '@/components/Notice';
import PageHeading from '@/components/PageHeading';
import StatusActions from '@/features/bookings/StatusActions';
import StatusBadge from '@/features/bookings/StatusBadge';
import { listAllBookings } from '@/lib/api';
import { ApiError } from '@/lib/api-error';
import { CORRELATION_HEADER } from '@/lib/correlation';
import { formatDateTime } from '@/lib/format';
import { requireRole } from '@/lib/session';
import type { BookingStatus } from '@/lib/types';

export const metadata: Metadata = { title: 'All loans' };

// SSR: staff act on this list, so it must be current.
export const dynamic = 'force-dynamic';

const FILTERS: { label: string; status?: BookingStatus }[] = [
  { label: 'All' },
  { label: 'Pending', status: 'pending' },
  { label: 'Confirmed', status: 'confirmed' },
  { label: 'Completed', status: 'completed' },
  { label: 'Cancelled', status: 'cancelled' },
];

/** The second role check. The middleware has already checked, but the page does not rely on that. */
async function requireStaff(): Promise<string> {
  try {
    return (await requireRole('staff', await headers())).token;
  } catch (err) {
    if (err instanceof ApiError) redirect(err.status === 403 ? '/forbidden' : '/login?callbackUrl=/staff');
    throw err;
  }
}

export default async function StaffPage({ searchParams }: { searchParams: Promise<{ status?: string | string[] }> }) {
  const token = await requireStaff();
  const params = await searchParams;
  const active = FILTERS.find((f) => f.status !== undefined && f.status === params.status)?.status;

  return (
    <>
      <PageHeading title="All loans">Confirm requests, and mark equipment as returned when it comes back.</PageHeading>
      <nav aria-label="Filter by status" className="mb-4 flex flex-wrap gap-2">
        {FILTERS.map(({ label, status }) => (
          <Link
            key={label}
            href={status ? `/staff?status=${status}` : '/staff'}
            aria-current={status === active ? 'page' : undefined}
            className="btn aria-[current=page]:border-brand aria-[current=page]:bg-brand-soft aria-[current=page]:text-brand-dark"
          >
            {label}
          </Link>
        ))}
      </nav>
      {/* The boundary is needed, not only nice: the data of a long table arrives in several pieces, and
          without it React can meet a missing piece while hydrating and report error #418. */}
      <Suspense key={active ?? 'all'} fallback={<p role="status" className="text-muted">Loading loans…</p>}>
        <Loans token={token} status={active} />
      </Suspense>
    </>
  );
}

async function Loans({ token, status }: { token: string; status: BookingStatus | undefined }) {
  const correlationId = (await headers()).get(CORRELATION_HEADER) ?? undefined;
  const result = await listAllBookings(token, status, correlationId).catch((err: unknown) => {
    if (err instanceof ApiError) return err;
    throw err;
  });

  if (result instanceof ApiError) {
    return (
      <Notice tone="danger" title="The loans could not be loaded">
        <p>{result.message}</p>
        <a href="/staff" className="mt-2 inline-block font-medium underline">
          Try again
        </a>
      </Notice>
    );
  }
  if (result.data.length === 0) {
    return <Notice tone="neutral">{status ? `There are no ${status} loans.` : 'No student has requested a loan yet.'}</Notice>;
  }

  return (
    <div className="panel overflow-x-auto">
      <table className="w-full min-w-3xl text-left text-sm">
        <thead className="border-b border-line text-muted">
          <tr>
            {['Loan', 'Student', 'Equipment', 'Units', 'Requested', 'Status', 'Actions'].map((heading) => (
              <th key={heading} scope="col" className="px-4 py-3 font-medium">
                {heading}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {result.data.map((b) => (
            <tr key={b.id}>
              <td className="px-4 py-3 font-mono">{b.id}</td>
              <td className="px-4 py-3">{b.student.name}</td>
              <td className="px-4 py-3">{b.resourceName}</td>
              <td className="px-4 py-3 font-mono">{b.units}</td>
              <td className="px-4 py-3 whitespace-nowrap">{formatDateTime(b.createdAt)}</td>
              <td className="px-4 py-3">
                <StatusBadge status={b.status} />
              </td>
              <td className="px-4 py-2">
                <StatusActions id={b.id} status={b.status} label={`loan ${b.id}`} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
