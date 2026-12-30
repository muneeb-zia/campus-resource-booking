import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="max-w-prose py-10">
      <p className="font-mono text-sm text-muted">404</p>
      <h1 className="mt-1 text-3xl font-semibold tracking-tight">This page does not exist</h1>
      <p className="mt-3 text-muted">Check the address, or start again from the home page.</p>
      <Link href="/" className="btn btn-primary mt-6">
        Go to the home page
      </Link>
    </div>
  );
}
