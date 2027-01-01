import { describe, it, expect } from 'vitest';
import { capacityStatus } from '@/lib/sprint-capacity';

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
