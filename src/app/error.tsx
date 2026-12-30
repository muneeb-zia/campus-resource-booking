'use client';

export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div role="alert" className="max-w-prose py-10">
      <h1 className="text-3xl font-semibold tracking-tight">This page could not be loaded</h1>
      <p className="mt-3 text-muted">The booking service may be restarting. Nothing you saved has been lost.</p>
      <button type="button" className="btn btn-primary mt-6" onClick={reset}>
        Try again
      </button>
    </div>
  );
}
