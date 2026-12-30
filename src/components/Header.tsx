import Link from 'next/link';
import NavLinks from './NavLinks';

export default function Header() {
  return (
    <header className="border-b border-line bg-panel">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-1 px-4 py-2 sm:px-6">
        <Link href="/" className="flex min-h-10 items-center gap-2 font-semibold">
          <svg viewBox="0 0 32 32" className="size-7" aria-hidden="true">
            <rect width="32" height="32" rx="7" className="fill-brand" />
            <path d="M6 17h5l3-8 4 15 3-7h5" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          CUI Lab Equipment
        </Link>
        <NavLinks />
      </div>
    </header>
  );
}
