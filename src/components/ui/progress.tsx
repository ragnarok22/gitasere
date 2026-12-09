export function Progress({ value, label }: { value: number; label: string }) {
  const percent = Math.round(value * 100);
  return (
    <div>
      <div className="mb-2 flex justify-between gap-4 font-poster text-xl">
        <span>{label}</span>
        <span>{percent} %</span>
      </div>
      <div
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
        className="h-6 border-4 border-ink bg-paper"
      >
        <div className="h-full bg-tomato" style={{ width: `${percent}%` }} />
      </div>
    </div>
  );
}
