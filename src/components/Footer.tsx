import { STUDENT } from '@/lib/student';

export default function Footer() {
  return (
    <footer className="border-t border-line bg-panel">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-1 px-4 py-5 text-sm sm:px-6">
        <p>
          <span className="font-semibold">{STUDENT.name}</span>{' '}
          <span className="ml-1 font-mono text-muted">{STUDENT.regNo}</span>
        </p>
        <p className="text-muted">CSC337 Lab Final. Student coursework, not an official CUI website.</p>
      </div>
    </footer>
  );
}
