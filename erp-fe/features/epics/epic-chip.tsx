import { contrastText, safeColour } from './epic-utils';

interface EpicChipProps {
  epicKey?: string | null;
  epicName?: string | null;
  epicColour?: string | null;
  className?: string;
}

/** Small coloured label showing which epic an issue belongs to. Renders nothing for epic-less issues. */
export function EpicChip({ epicKey, epicName, epicColour, className = '' }: EpicChipProps) {
  if (!epicKey) return null;
  const bg = safeColour(epicColour);
  return (
    <span
      data-testid="epic-chip"
      title={epicName ? `${epicKey} · ${epicName}` : epicKey}
      className={`inline-flex max-w-32 shrink-0 items-center truncate rounded px-1.5 py-0.5 text-[9px] font-bold ${className}`}
      style={{ backgroundColor: bg, color: contrastText(bg) }}
    >
      {epicName ?? epicKey}
    </span>
  );
}
