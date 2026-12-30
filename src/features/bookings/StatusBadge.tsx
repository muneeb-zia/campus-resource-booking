import type { BookingStatus } from '@/lib/types';

const LOOK: Record<BookingStatus, [label: string, className: string]> = {
  pending: ['Pending', 'bg-warn-soft text-warn'],
  confirmed: ['Confirmed', 'bg-brand-soft text-brand-dark'],
  completed: ['Completed', 'bg-paper text-muted'],
  cancelled: ['Cancelled', 'bg-danger-soft text-danger'],
};

export default function StatusBadge({ status }: { status: BookingStatus }) {
  const [label, className] = LOOK[status];
  return <span className={`inline-block rounded px-2 py-0.5 text-sm font-medium ${className}`}>{label}</span>;
}
