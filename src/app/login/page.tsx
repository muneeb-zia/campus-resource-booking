import type { Metadata } from 'next';
import { Suspense } from 'react';
import LoginForm from '@/features/auth/LoginForm';

export const metadata: Metadata = { title: 'Log in' };

export default function LoginPage() {
  return (
    <div className="panel mx-auto max-w-sm p-6">
      <h1 className="text-2xl font-semibold tracking-tight">Log in</h1>
      <p className="mt-1 mb-5 text-sm text-muted">Use your lab booking account.</p>
      {/* The form reads the URL, which a static page only knows in the browser. */}
      <Suspense>
        <LoginForm />
      </Suspense>
    </div>
  );
}
