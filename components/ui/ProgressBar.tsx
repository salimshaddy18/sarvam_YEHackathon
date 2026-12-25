/** A thin bar showing how far through a book someone is, from 0 to 1. */
export function ProgressBar({ value, label }: { value: number; label: string }) {
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuenow={Math.round(value * 100)}
      aria-valuemin={0}
      aria-valuemax={100}
      className="h-1 overflow-hidden rounded-full bg-line"
    >
      <div
        className="fill-up h-full origin-left bg-accent"
        style={{ transform: `scaleX(${value})` }}
      />
    </div>
  );
}
