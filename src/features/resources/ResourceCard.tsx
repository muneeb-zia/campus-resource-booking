import Link from 'next/link';
import type { Resource } from '@/lib/types';
import UnitMeter from './UnitMeter';

export default function ResourceCard({ resource }: { resource: Resource }) {
  const { id, name, description, labLocation, available, totalQuantity } = resource;
  return (
    <article className="panel relative flex h-full flex-col p-5 transition-colors hover:border-brand">
      <p className="text-sm text-muted">{labLocation}</p>
      <h2 className="mt-1 text-lg leading-snug font-semibold">
        {/* The link's ::after covers the card, so all of it is clickable but it is announced once. */}
        <Link href={`/resources/${id}`} className="after:absolute after:inset-0 after:rounded-lg">
          {name}
        </Link>
      </h2>
      <p className="mt-2 mb-5 text-sm text-muted">{description}</p>
      <div className="mt-auto">
        <UnitMeter available={available} total={totalQuantity} />
      </div>
    </article>
  );
}
