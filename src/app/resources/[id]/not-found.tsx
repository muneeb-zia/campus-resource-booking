import Link from 'next/link';

export default function ResourceNotFound() {
  return (
    <div className="max-w-prose py-10">
      <p className="font-mono text-sm text-muted">404</p>
      <h1 className="mt-1 text-3xl font-semibold tracking-tight">We don’t have that equipment</h1>
      <p className="mt-3 text-muted">The link may be mistyped, or the item is no longer lent out.</p>
      <Link href="/resources" className="btn btn-primary mt-6">
        Browse equipment
      </Link>
    </div>
  );
}
