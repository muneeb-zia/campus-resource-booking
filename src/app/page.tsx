import Link from 'next/link';

// SSG: no request data and no API call, so it is built once and served as a file.
export const dynamic = 'force-static';

const STEPS = [
  ['Find the equipment', 'Search by name, use or lab, and see how many units are free.'],
  ['Request the units you need', 'Your loan is saved as pending and the units are held for you straight away.'],
  ['Collect it from the lab', 'Lab staff confirm the loan, then mark it completed when you bring everything back.'],
];

export default function LandingPage() {
  return (
    <>
      <section className="max-w-3xl py-6 sm:py-12">
        <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">Borrow lab equipment without the paperwork</h1>
        <p className="mt-4 max-w-prose text-lg text-muted">
          Oscilloscopes, development boards, cameras and more from the labs at COMSATS University Islamabad. Check what
          is free, request a loan and follow it until it is returned.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link href="/resources" className="btn btn-primary">
            Browse equipment
          </Link>
          <Link href="/dashboard" className="btn">
            See my loans
          </Link>
        </div>
      </section>
      <section aria-labelledby="how" className="border-t border-line pt-8">
        <h2 id="how" className="text-xl font-semibold">
          How a loan works
        </h2>
        <ol className="mt-5 grid gap-6 md:grid-cols-3">
          {STEPS.map(([title, text], i) => (
            <li key={title} className="border-l-2 border-brand pl-4">
              <h3 className="font-semibold">
                {i + 1}. {title}
              </h3>
              <p className="mt-1 text-muted">{text}</p>
            </li>
          ))}
        </ol>
      </section>
    </>
  );
}
