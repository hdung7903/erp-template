import type { KanbanIssue } from './types';

/** Quick filters of the board; persisted in the URL query string so a filtered view can be shared. */
export interface BoardFilters {
  mine: boolean;
  /** Assignee id, or {@link UNASSIGNED}; '' = any. */
  assignee: string;
  type: '' | KanbanIssue['type'];
  priority: '' | KanbanIssue['priority'];
  q: string;
}

export type Swimlane = 'none' | 'assignee' | 'priority';

export const UNASSIGNED = 'none';
export const EMPTY_FILTERS: BoardFilters = { mine: false, assignee: '', type: '', priority: '', q: '' };

const TYPES: KanbanIssue['type'][] = ['EPIC', 'STORY', 'TASK', 'BUG'];
export const PRIORITIES: KanbanIssue['priority'][] = ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW'];
export const ISSUE_TYPES = TYPES;

type ParamsLike = { get(name: string): string | null };

export function parseBoardParams(params: ParamsLike): { filters: BoardFilters; lanes: Swimlane } {
  const type = params.get('type') ?? '';
  const priority = params.get('priority') ?? '';
  const lanes = params.get('lanes');
  return {
    filters: {
      mine: params.get('mine') === '1',
      assignee: params.get('assignee') ?? '',
      type: (TYPES as string[]).includes(type) ? (type as BoardFilters['type']) : '',
      priority: (PRIORITIES as string[]).includes(priority) ? (priority as BoardFilters['priority']) : '',
      q: params.get('q') ?? '',
    },
    lanes: lanes === 'assignee' || lanes === 'priority' ? lanes : 'none',
  };
}

/** Serialises to a query string (without '?'); defaults are omitted. */
export function serializeBoardParams(filters: BoardFilters, lanes: Swimlane, base?: URLSearchParams): string {
  const p = new URLSearchParams(base);
  for (const k of ['mine', 'assignee', 'type', 'priority', 'q', 'lanes']) p.delete(k);
  if (filters.mine) p.set('mine', '1');
  if (filters.assignee) p.set('assignee', filters.assignee);
  if (filters.type) p.set('type', filters.type);
  if (filters.priority) p.set('priority', filters.priority);
  if (filters.q.trim()) p.set('q', filters.q.trim());
  if (lanes !== 'none') p.set('lanes', lanes);
  return p.toString();
}

export function hasActiveFilters(f: BoardFilters): boolean {
  return f.mine || !!f.assignee || !!f.type || !!f.priority || !!f.q.trim();
}

export function applyBoardFilters(issues: KanbanIssue[], f: BoardFilters, currentUserId?: string | null): KanbanIssue[] {
  const q = f.q.trim().toLowerCase();
  return issues.filter((i) => {
    if (f.mine && (!currentUserId || i.assigneeId !== currentUserId)) return false;
    if (f.assignee) {
      if (f.assignee === UNASSIGNED ? !!i.assigneeId : i.assigneeId !== f.assignee) return false;
    }
    if (f.type && i.type !== f.type) return false;
    if (f.priority && i.priority !== f.priority) return false;
    if (q && !`${i.key} ${i.title}`.toLowerCase().includes(q)) return false;
    return true;
  });
}

export interface Lane {
  id: string;
  label: string;
  issues: KanbanIssue[];
}

/** Groups issues into swimlanes; empty lanes are dropped. `unassignedLabel` names the no-assignee lane. */
export function groupSwimlanes(issues: KanbanIssue[], lanes: Swimlane, unassignedLabel: string): Lane[] {
  if (lanes === 'none') return [{ id: 'all', label: '', issues }];
  if (lanes === 'priority') {
    return PRIORITIES.map((p) => ({ id: p, label: p, issues: issues.filter((i) => i.priority === p) })).filter((l) => l.issues.length > 0);
  }
  const map = new Map<string, Lane>();
  for (const i of issues) {
    const id = i.assigneeId ?? UNASSIGNED;
    const lane = map.get(id) ?? { id, label: i.assigneeId ? i.assignee.name : unassignedLabel, issues: [] };
    lane.issues.push(i);
    map.set(id, lane);
  }
  // unassigned lane last
  return [...map.values()].sort((a, b) => (a.id === UNASSIGNED ? 1 : b.id === UNASSIGNED ? -1 : a.label.localeCompare(b.label)));
}

export type WipState = 'none' | 'ok' | 'full' | 'over';

/** none = no limit; full = exactly at the limit; over = exceeded. */
export function wipState(count: number, limit?: number | null): WipState {
  if (!limit) return 'none';
  if (count > limit) return 'over';
  return count === limit ? 'full' : 'ok';
}

/** Moving a card into this column would push it beyond its limit. */
export function wouldExceedWip(count: number, limit?: number | null): boolean {
  return !!limit && count + 1 > limit;
}
