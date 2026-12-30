/** One segment per unit, so "2 of 5" can be seen at a glance. The number is always written next to it. */
export default function UnitMeter({ available, total }: { available: number; total: number }) {
  const colour = available === 0 ? 'bg-danger' : available <= Math.ceil(total * 0.2) ? 'bg-warn' : 'bg-brand';
  const text = available === 0 ? 'text-danger' : 'text-ink';
  return (
    <div>
      <p className={`text-sm font-medium ${text}`}>
        {available === 0 ? `None of ${total} available` : `${available} of ${total} available`}
      </p>
      <div aria-hidden="true" className="mt-1.5 flex h-2 gap-0.5">
        {Array.from({ length: total }, (_, i) => (
          <span key={i} className={`flex-1 rounded-[1px] ${i < available ? colour : 'bg-line'}`} />
        ))}
      </div>
    </div>
  );
}
