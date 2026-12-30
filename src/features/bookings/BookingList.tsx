'use client';

import Link from 'next/link';
import Notice from '@/components/Notice';
import { formatDateTime, plural } from '@/lib/format';
import { useMyBookings } from './hooks';
import StatusBadge from './StatusBadge';

export default function BookingList() {
  const bookings = useMyBookings();

  if (bookings.isPending) {
    return (
      <div role="status" className="animate-pulse space-y-3">
        <span className="sr-only">Loading your loans</span>
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-20 rounded-lg bg-line/60" />
        ))}
      </div>
    );
  }

  // Data from an earlier load stays on screen if only a background refresh fails.
  if (!bookings.data) {
    return (
      <Notice tone="danger" title="Your loans could not be loaded">
        <p>{bookings.error?.message}</p>
        <button type="button" onClick={() => bookings.refetch()} className="mt-2 cursor-pointer font-medium underline">
          Try again
        </button>
      </Notice>
    );
  }

  if (bookings.data.length === 0) {
    return (
      <Notice tone="neutral" title="You have no loans yet">
        <p>
          Request one with the form, or{' '}
          <Link href="/resources" className="link">
            browse the equipment
          </Link>{' '}
          first.
        </p>
      </Notice>
    );
  }

  return (
    <ul aria-label="My loans" className="panel divide-y divide-line">
      {bookings.data.map((b) => (
        <li key={b.id} className={`flex flex-wrap items-center justify-between gap-x-4 gap-y-2 p-4 ${b.saving ? 'opacity-60' : ''}`}>
          <div className="min-w-0">
            <p className="font-medium">
              <Link href={`/resources/${b.resourceId}`} className="hover:underline">
                {b.resourceName}
              </Link>
            </p>
            <p className="text-sm text-muted">
              {plural(b.units, 'unit')}, {b.labLocation}, requested {formatDateTime(b.createdAt)}
            </p>
          </div>
          {b.saving ? <span className="text-sm text-muted">Saving…</span> : <StatusBadge status={b.status} />}
        </li>
      ))}
    </ul>
  );
}
