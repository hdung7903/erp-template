import { describe, it, expect } from 'vitest';
import {
  applyBoardFilters,
  EMPTY_FILTERS,
  groupSwimlanes,
  hasActiveFilters,
  parseBoardParams,
  serializeBoardParams,
  wipState,
  wouldExceedWip,
} from '@/features/board/board-filters';
import type { KanbanIssue } from '@/features/board/types';

const issue = (o: Partial<KanbanIssue>): KanbanIssue => ({
  id: 'i1', key: 'ERP-1', title: 'Fix login', type: 'BUG', priority: 'HIGH', status: 'TODO', points: 1,
  assigneeId: 'u1', assignee: { name: 'An', avatar: '' }, ...o,
});
const list = [
  issue({}),
  issue({ id: 'i2', key: 'ERP-2', title: 'Add report', type: 'TASK', priority: 'LOW', assigneeId: 'u2', assignee: { name: 'Binh', avatar: '' } }),
  issue({ id: 'i3', key: 'ERP-3', title: 'Cleanup', type: 'STORY', priority: 'HIGH', assigneeId: undefined, assignee: { name: 'x', avatar: '' } }),
];

describe('board filters', () => {
  it('round-trips through URL params and drops defaults', () => {
    const f = { ...EMPTY_FILTERS, mine: true, type: 'BUG' as const, priority: 'HIGH' as const, q: ' login ' };
    const qs = serializeBoardParams(f, 'assignee');
    expect(qs).toBe('mine=1&type=BUG&priority=HIGH&q=login&lanes=assignee');
    const back = parseBoardParams(new URLSearchParams(qs));
    expect(back.lanes).toBe('assignee');
    expect(back.filters).toEqual({ ...f, q: 'login' });
    expect(serializeBoardParams(EMPTY_FILTERS, 'none')).toBe('');
  });

  it('keeps unrelated params and ignores invalid values', () => {
    expect(serializeBoardParams(EMPTY_FILTERS, 'none', new URLSearchParams('tab=x&mine=1'))).toBe('tab=x');
    const { filters, lanes } = parseBoardParams(new URLSearchParams('type=NOPE&priority=zzz&lanes=bogus'));
    expect(filters).toEqual(EMPTY_FILTERS);
    expect(lanes).toBe('none');
    expect(hasActiveFilters(filters)).toBe(false);
  });

  it('filters by mine, assignee, type, priority and text', () => {
    expect(applyBoardFilters(list, { ...EMPTY_FILTERS, mine: true }, 'u2').map((i) => i.id)).toEqual(['i2']);
    expect(applyBoardFilters(list, { ...EMPTY_FILTERS, mine: true }, null)).toEqual([]);
    expect(applyBoardFilters(list, { ...EMPTY_FILTERS, assignee: 'u1' }).map((i) => i.id)).toEqual(['i1']);
    expect(applyBoardFilters(list, { ...EMPTY_FILTERS, assignee: 'none' }).map((i) => i.id)).toEqual(['i3']);
    expect(applyBoardFilters(list, { ...EMPTY_FILTERS, type: 'TASK' }).map((i) => i.id)).toEqual(['i2']);
    expect(applyBoardFilters(list, { ...EMPTY_FILTERS, priority: 'HIGH' }).map((i) => i.id)).toEqual(['i1', 'i3']);
    expect(applyBoardFilters(list, { ...EMPTY_FILTERS, q: 'erp-2' }).map((i) => i.id)).toEqual(['i2']);
    expect(applyBoardFilters(list, { ...EMPTY_FILTERS, q: 'REPORT', priority: 'LOW' }).map((i) => i.id)).toEqual(['i2']);
  });

  it('groups swimlanes by assignee (unassigned last) and priority (ordered, no empty lanes)', () => {
    const byAssignee = groupSwimlanes(list, 'assignee', 'Unassigned');
    expect(byAssignee.map((l) => l.label)).toEqual(['An', 'Binh', 'Unassigned']);
    const byPrio = groupSwimlanes(list, 'priority', '');
    expect(byPrio.map((l) => [l.id, l.issues.length])).toEqual([['HIGH', 2], ['LOW', 1]]);
    expect(groupSwimlanes(list, 'none', '')).toEqual([{ id: 'all', label: '', issues: list }]);
  });
});

describe('WIP helpers', () => {
  it('classifies count against limit', () => {
    expect(wipState(5, null)).toBe('none');
    expect(wipState(2, 3)).toBe('ok');
    expect(wipState(3, 3)).toBe('full');
    expect(wipState(4, 3)).toBe('over');
  });
  it('warns only when the move would exceed the limit', () => {
    expect(wouldExceedWip(3, 3)).toBe(true);
    expect(wouldExceedWip(2, 3)).toBe(false);
    expect(wouldExceedWip(9, null)).toBe(false);
  });
});
