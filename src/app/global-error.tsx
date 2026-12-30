'use client';

import Footer from '@/components/Footer';
import './globals.css';

/** Replaces the root layout when the layout itself fails, so it brings its own footer. */
export default function GlobalError({ reset }: { error: Error; reset: () => void }) {
  return (
    <html lang="en">
      <body className="flex min-h-dvh flex-col">
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-16 sm:px-6">
          <h1 className="text-3xl font-semibold">Something went wrong</h1>
          <button type="button" className="btn btn-primary mt-6" onClick={reset}>
            Reload the page
          </button>
        </main>
        <Footer />
      </body>
    </html>
  );
}
