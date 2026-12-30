import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { cache } from 'react';
import UnitMeter from '@/features/resources/UnitMeter';
import { getResource, listResources } from '@/lib/api';
import { ApiError } from '@/lib/api-error';

// ISR: built ahead of time and refreshed at most once a minute. A booking made through this site
// also refreshes the page at once, with revalidatePath in the booking Route Handler.
export const revalidate = 60;

type Props = { params: Promise<{ id: string }> };

/** Builds every known item. If the API is down during the build, pages are built on first visit instead. */
export async function generateStaticParams() {
  try {
    const { data } = await listResources({ limit: 100 }, { revalidate });
    return data.map(({ id }) => ({ id: String(id) }));
  } catch (err) {
    if (err instanceof ApiError) return [];
    throw err;
  }
}

// cache() lets the metadata and the page share one lookup.
const load = cache(async (id: string) => (/^[1-9]\d{0,9}$/.test(id) ? getResource(id, { revalidate }) : null));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const resource = await load((await params).id);
  return resource ? { title: resource.name, description: resource.description } : { title: 'Equipment not found' };
}

export default async function ResourcePage({ params }: Props) {
  const resource = await load((await params).id);
  if (!resource) notFound();

  return (
    <>
      <Link href="/resources" className="link text-sm">
        All equipment
      </Link>
      <div className="mt-4 grid gap-8 md:grid-cols-[1fr_20rem]">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">{resource.name}</h1>
          <p className="mt-3 max-w-prose text-lg text-muted">{resource.description}</p>
          <dl className="mt-6 grid max-w-md grid-cols-[auto_1fr] gap-x-6 gap-y-2">
            <dt className="text-muted">Collect from</dt>
            <dd className="font-medium">{resource.labLocation}</dd>
            <dt className="text-muted">Units owned</dt>
            <dd className="font-medium">{resource.totalQuantity}</dd>
          </dl>
        </div>
        <aside className="panel h-fit p-5">
          <UnitMeter available={resource.available} total={resource.totalQuantity} />
          <Link href={`/dashboard?resource=${resource.id}`} className="btn btn-primary mt-5 w-full">
            Request a loan
          </Link>
          <p className="mt-3 text-sm text-muted">
            This count can be up to a minute old. It is checked again when you send your request.
          </p>
        </aside>
      </div>
    </>
  );
}
