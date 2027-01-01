import { percent, safeColour } from './epic-utils';

interface EpicProgressBarProps {
  done: number;
  total: number;
  colour?: string | null;
  label: string;
  className?: string;
}

/** Accessible progress bar (role=progressbar) filled in the epic's colour. */
export function EpicProgressBar({ done, total, colour, label, className = '' }: EpicProgressBarProps) {
  const pct = percent(done, total);
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={pct}
      className={`h-2 overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-900 ${className}`}
    >
      <div className="h-full transition-all" style={{ width: `${pct}%`, backgroundColor: safeColour(colour) }} />
    </div>
  );
}
