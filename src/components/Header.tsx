import Image from 'next/image';
import Link from 'next/link';
import logo from '@/assets/cui-logo.png';
import NavLinks from './NavLinks';

export default function Header() {
  return (
    <header className="bg-cui text-white [&_:focus-visible]:outline-white">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-1 px-4 py-3 sm:px-6">
        <Link href="/" className="flex items-center gap-3">
          <Image src={logo} alt="" width={48} height={48} priority className="size-12" />
          <span className="leading-tight">
            <span className="block font-semibold">CUI Lab Equipment</span>
            <span className="hidden text-sm text-white/85 sm:block">COMSATS University Islamabad</span>
          </span>
        </Link>
        <NavLinks />
      </div>
    </header>
  );
}
