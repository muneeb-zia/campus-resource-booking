import type { Metadata } from 'next';
import Form from 'next/form';
import { headers } from 'next/headers';
import Link from 'next/link';
import { Suspense } from 'react';
import Notice from '@/components/Notice';
import PageHeading from '@/components/PageHeading';
import Pagination, { resourcesHref } from '@/features/resources/Pagination';
import ResourceCard from '@/features/resources/ResourceCard';
import { listResources } from '@/lib/api';
import { ApiError } from '@/lib/api-error';
import { CORRELATION_HEADER } from '@/lib/correlation';
import { plural } from '@/lib/format';

export const metadata: Metadata = { title: 'Equipment' };

// SSR: search, page number and unit counts are different on every request.
export const dynamic = 'force-dynamic';

const PAGE_SIZE = 6;

type SearchParams = Promise<{ q?: string | string[]; page?: string | string[] }>;
const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value) ?? '';

export default async function ResourcesPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const q = first(params.q).trim().slice(0, 100);
  const page = Math.min(Math.max(Math.trunc(Number(first(params.page))) || 1, 1), 100_000);

  return (
    <>
      <PageHeading title="Equipment">Open an item to see its details and request a loan.</PageHeading>
      <Form action="/resources" role="search" className="mb-6 flex max-w-xl gap-2">
        <label htmlFor="q" className="sr-only">
          Search equipment
        </label>
        {/* The key resets the box when the query changes through a link, for example "Clear search". */}
        <input key={q} id="q" name="q" type="search" defaultValue={q} maxLength={100} placeholder="Name, use or lab" className="field" />
        <button type="submit" className="btn btn-primary">
          Search
        </button>
      </Form>
      <Suspense key={`${q}|${page}`} fallback={<ResultsSkeleton />}>
        <Results q={q} page={page} />
      </Suspense>
    </>
  );
}

async function Results({ q, page }: { q: string; page: number }) {
  const correlationId = (await headers()).get(CORRELATION_HEADER) ?? undefined;
  const result = await listResources({ q, page, limit: PAGE_SIZE }, { correlationId }).catch((err: unknown) => {
    if (err instanceof ApiError) return err;
    throw err;
  });

  if (result instanceof ApiError) {
    return (
      <Notice tone="danger" title="The equipment list could not be loaded">
        <p>{result.message}</p>
        <a href={resourcesHref(q, page)} className="mt-2 inline-block font-medium underline">
          Try again
        </a>
      </Notice>
    );
  }

  const { data, meta } = result;
  if (data.length === 0) {
    return (
      <Notice tone="neutral" title={meta.total === 0 ? `Nothing matches “${q}”` : 'This page is past the end of the list'}>
        <Link href={meta.total === 0 ? '/resources' : resourcesHref(q, 1)} className="link">
          {meta.total === 0 ? 'Clear search' : 'Go to the first page'}
        </Link>
      </Notice>
    );
  }

  return (
    <>
      <p className="mb-4 text-sm text-muted">
        {plural(meta.total, 'item')}
        {q && (
          <>
            {' '}
            for “{q}”.{' '}
            <Link href="/resources" className="link">
              Clear search
            </Link>
          </>
        )}
      </p>
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {data.map((resource) => (
          <li key={resource.id}>
            <ResourceCard resource={resource} />
          </li>
        ))}
      </ul>
      <Pagination meta={meta} q={q} />
    </>
  );
}

function ResultsSkeleton() {
  return (
    <div role="status">
      <span className="sr-only">Loading equipment</span>
      <div className="mt-9 grid animate-pulse gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: PAGE_SIZE }, (_, i) => (
          <div key={i} className="h-48 rounded-lg bg-line/60" />
        ))}
      </div>
    </div>
  );
}
