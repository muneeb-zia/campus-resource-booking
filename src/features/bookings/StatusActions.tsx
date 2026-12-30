'use client';

import { useRouter } from 'next/navigation';
import { useTransition } from 'react';
import type { BookingStatus } from '@/lib/types';
import { useChangeStatus } from './hooks';

/** The forward moves the API accepts from each status. */
const MOVES: Record<BookingStatus, [to: BookingStatus, label: string][]> = {
  pending: [
    ['confirmed', 'Confirm'],
    ['cancelled', 'Cancel'],
  ],
  confirmed: [
    ['completed', 'Mark returned'],
    ['cancelled', 'Cancel'],
  ],
  completed: [],
  cancelled: [],
};

export default function StatusActions({ id, status, label }: { id: number; status: BookingStatus; label: string }) {
  const router = useRouter();
  const [refreshing, startRefresh] = useTransition();
  const change = useChangeStatus(id);
  if (MOVES[status].length === 0) return null;

  // On failure too: a 409 means another member of staff already changed this loan.
  const move = (to: BookingStatus) => change.mutate(to, { onSettled: () => startRefresh(() => router.refresh()) });

  return (
    <div className="flex flex-wrap items-center gap-2">
      {MOVES[status].map(([to, text]) => (
        <button
          key={to}
          type="button"
          className="btn"
          disabled={change.isPending || refreshing}
          onClick={() => move(to)}
          aria-label={`${text}: ${label}`}
        >
          {text}
        </button>
      ))}
      {change.isError && (
        <p role="alert" className="w-full text-sm text-danger">
          {change.error.message}
        </p>
      )}
    </div>
  );
}
