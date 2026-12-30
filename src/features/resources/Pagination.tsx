import Link from 'next/link';
import type { PageMeta } from '@/lib/types';

export const resourcesHref = (q: string, page: number) => {
  const query = new URLSearchParams({ ...(q && { q }), ...(page > 1 && { page: String(page) }) }).toString();
  return query ? `/resources?${query}` : '/resources';
};

/** Plain links: the page number lives in the URL, so it can be shared and the back button works. */
export default function Pagination({ meta, q }: { meta: PageMeta; q: string }) {
  const { page, totalPages } = meta;
  if (totalPages <= 1) return null;

  const step = (label: string, target: number, enabled: boolean) =>
    enabled ? (
      <Link href={resourcesHref(q, target)} className="btn">
        {label}
      </Link>
    ) : (
      <span aria-disabled="true" className="btn pointer-events-none opacity-50">
        {label}
      </span>
    );

  return (
    <nav aria-label="Pages" className="mt-8 flex items-center justify-between gap-3">
      {step('Previous', page - 1, page > 1)}
      <p className="text-sm text-muted">
        Page {page} of {totalPages}
      </p>
      {step('Next', page + 1, page < totalPages)}
    </nav>
  );
}
