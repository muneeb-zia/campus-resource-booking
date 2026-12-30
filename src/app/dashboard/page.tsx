import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { auth } from '@/auth';
import PageHeading from '@/components/PageHeading';
import BookingForm from '@/features/bookings/BookingForm';
import BookingList from '@/features/bookings/BookingList';

export const metadata: Metadata = { title: 'My loans' };

// The shell is rendered per request for the session. The loans are loaded in the browser by
// Client Components with TanStack Query.
export default async function DashboardPage({ searchParams }: { searchParams: Promise<{ resource?: string | string[] }> }) {
  const session = await auth();
  if (!session) redirect('/login?callbackUrl=/dashboard');
  if (session.user.role === 'staff') redirect('/staff'); // staff cannot borrow
  const { resource } = await searchParams;

  return (
    <>
      <PageHeading title="My loans">Request equipment and follow each loan until it is returned.</PageHeading>
      <div className="grid items-start gap-8 lg:grid-cols-[22rem_1fr]">
        <section aria-labelledby="new-loan" className="panel p-5">
          <h2 id="new-loan" className="mb-4 text-lg font-semibold">
            Request a loan
          </h2>
          <BookingForm initialResourceId={typeof resource === 'string' ? resource : undefined} />
        </section>
        <section aria-labelledby="loans">
          <h2 id="loans" className="mb-4 text-lg font-semibold">
            Your loans
          </h2>
          <BookingList />
        </section>
      </div>
    </>
  );
}
