import type { ReactNode } from 'react';

const TONES = {
  danger: 'border-danger/40 bg-danger-soft text-danger',
  success: 'border-brand/30 bg-brand-soft text-brand-dark',
  neutral: 'border-line bg-panel text-ink',
};

/** One look for every message. Errors are announced at once by screen readers, the rest politely. */
export default function Notice({
  tone,
  title,
  children,
}: {
  tone: keyof typeof TONES;
  title?: string;
  children: ReactNode;
}) {
  return (
    <div role={tone === 'danger' ? 'alert' : 'status'} className={`rounded-md border px-4 py-3 text-sm ${TONES[tone]}`}>
      {title && <p className="font-semibold">{title}</p>}
      {children}
    </div>
  );
}
