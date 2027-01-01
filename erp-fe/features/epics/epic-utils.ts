import type { EpicDto } from '@/services/epic';

/** Filter sentinel: issues that belong to no epic. `null` means "no filter". */
export const NO_EPIC = '__none__';

export const EPIC_COLOURS = ['#7C3AED', '#2563EB', '#0891B2', '#059669', '#D97706', '#DC2626', '#DB2777', '#52525B'] as const;

const HEX = /^#[0-9A-Fa-f]{6}$/;

/** Falls back to the default epic colour for anything that is not #RRGGBB (never inject raw strings into styles). */
export function safeColour(colour: string | null | undefined): string {
  return colour && HEX.test(colour) ? colour : EPIC_COLOURS[0];
}

/** Black or white, whichever reads better on the given background colour. */
export function contrastText(colour: string): string {
  const c = safeColour(colour).slice(1);
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(c.slice(i, i + 2), 16));
  return (r * 299 + g * 587 + b * 114) / 1000 > 150 ? '#18181B' : '#FFFFFF';
}

export function percent(done: number, total: number): number {
  if (!total || total <= 0) return 0;
  return Math.min(100, Math.max(0, Math.round((done / total) * 100)));
}

export function issueProgress(e: Pick<EpicDto, 'doneIssueCount' | 'issueCount'>): number {
  return percent(e.doneIssueCount, e.issueCount);
}

export function pointsProgress(e: Pick<EpicDto, 'doneStoryPoints' | 'storyPoints'>): number {
  return percent(e.doneStoryPoints, e.storyPoints);
}

/** Applies the backlog epic filter: null = everything, NO_EPIC = epic-less issues, otherwise one epic id. */
export function filterByEpic<T extends { epicId?: string | null }>(issues: T[], filter: string | null): T[] {
  if (filter === null) return issues;
  if (filter === NO_EPIC) return issues.filter((i) => !i.epicId);
  return issues.filter((i) => i.epicId === filter);
}
