import type { ReactNode } from 'react';

export default function PageHeading({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="mb-6">
      <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{title}</h1>
      {children && <p className="mt-1 max-w-prose text-muted">{children}</p>}
    </div>
  );
}
