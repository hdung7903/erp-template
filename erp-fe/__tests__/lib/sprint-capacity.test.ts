import { describe, it, expect } from 'vitest';
import { capacityStatus, sprintCapacity } from '@/lib/sprint-capacity';
import { filterByEpic } from '@/features/epics/epic-utils';

describe('capacityStatus', () => {
  it('treats null/0 capacity as not set', () => {
    expect(capacityStatus(10, null)).toMatchObject({ capacity: null, percent: null, over: false });
    expect(capacityStatus(10, 0).over).toBe(false);
  });
  it('is within capacity when committed <= capacity', () => {
    expect(capacityStatus(20, 20)).toMatchObject({ percent: 100, over: false, overBy: 0 });
    expect(capacityStatus(5, 20)).toMatchObject({ percent: 25, over: false });
  });
  it('warns when over capacity', () => {
    expect(capacityStatus(26, 20)).toMatchObject({ percent: 130, over: true, overBy: 6 });
  });
});

describe('sprintCapacity', () => {
  const issues = [
    { sprintId: 's1', storyPoints: 8, epicId: 'e1' },
    { sprintId: 's1', storyPoints: 8, epicId: null },
    { sprintId: 's1', storyPoints: null, epicId: 'e1' },
    { sprintId: 's2', storyPoints: 5, epicId: 'e1' },
    { sprintId: null, storyPoints: 3, epicId: 'e1' },
  ];
  it('sums only the sprint and treats null points as 0', () => {
    expect(sprintCapacity(issues, 's1', 10)).toMatchObject({ committed: 16, over: true, overBy: 6 });
  });
  it('is not fooled by an epic filter on the visible list', () => {
    // The visible list under the epic filter holds only 8 points of s1, but the sprint is still over capacity.
    expect(sprintCapacity(filterByEpic(issues, 'e1'), 's1', 10).over).toBe(false);
    expect(sprintCapacity(issues, 's1', 10).over).toBe(true);
  });
});
