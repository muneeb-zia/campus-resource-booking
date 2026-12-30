import type { Metadata } from 'next';
import { headers } from 'next/headers';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import Notice from '@/components/Notice';
import PageHeading from '@/components/PageHeading';
import StatusActions from '@/features/bookings/StatusActions';
import StatusBadge from '@/features/bookings/StatusBadge';
import { listAllBookings } from '@/lib/api';
import { ApiError } from '@/lib/api-error';
import { CORRELATION_HEADER } from '@/lib/correlation';
import { formatDateTime } from '@/lib/format';
import { requireRole } from '@/lib/session';
import type { Booking, BookingStatus } from '@/lib/types';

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

/** Checks the role again on the server, then loads the loans. An ApiError is returned so the page can show it. */
async function loadLoans(status: BookingStatus | undefined): Promise<Booking[] | ApiError> {
  const requestHeaders = await headers();
  try {
    const { token } = await requireRole('staff', requestHeaders);
    return (await listAllBookings(token, status, requestHeaders.get(CORRELATION_HEADER) ?? undefined)).data;
  } catch (err) {
    if (err instanceof ApiError) return err;
    throw err;
  }
}

export default async function StaffPage({ searchParams }: { searchParams: Promise<{ status?: string | string[] }> }) {
  const params = await searchParams;
  const active = FILTERS.find((f) => f.status !== undefined && f.status === params.status)?.status;
  const loans = await loadLoans(active);

  if (loans instanceof ApiError) {
    if (loans.status === 401) redirect('/login?callbackUrl=/staff');
    if (loans.status === 403) redirect('/forbidden');
  }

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
      {loans instanceof ApiError ? (
        <Notice tone="danger" title="The loans could not be loaded">
          <p>{loans.message}</p>
          <a href="/staff" className="mt-2 inline-block font-medium underline">
            Try again
          </a>
        </Notice>
      ) : loans.length === 0 ? (
        <Notice tone="neutral">{active ? `There are no ${active} loans.` : 'No student has requested a loan yet.'}</Notice>
      ) : (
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
              {loans.map((b) => (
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
      )}
    </>
  );
}
