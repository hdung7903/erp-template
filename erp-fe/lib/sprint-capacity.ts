export interface CapacityStatus {
  /** Story points currently in the sprint. */
  committed: number;
  capacity: number | null;
  /** 0-100+ (can exceed 100 when over capacity); null when no capacity is set. */
  percent: number | null;
  over: boolean;
  /** Points above capacity (0 when not over). */
  overBy: number;
}

/** Committed vs capacity for the backlog sprint header. Capacity 0/null means "not set". */
export function capacityStatus(committed: number, capacity: number | null | undefined): CapacityStatus {
  if (capacity == null || capacity <= 0) {
    return { committed, capacity: null, percent: null, over: false, overBy: 0 };
  }
  const over = committed > capacity;
  return {
    committed,
    capacity,
    percent: Math.round((committed / capacity) * 100),
    over,
    overBy: over ? committed - capacity : 0,
  };
}

/**
 * Capacity of one sprint computed from the project's *unfiltered* issue list: a backlog filter
 * (e.g. by epic) must not hide points from the capacity check.
 */
export function sprintCapacity(
  allIssues: ReadonlyArray<{ sprintId?: string | null; storyPoints?: number | null }>,
  sprintId: string,
  capacity: number | null | undefined,
): CapacityStatus {
  const committed = allIssues.reduce((sum, i) => (i.sprintId === sprintId ? sum + (i.storyPoints ?? 0) : sum), 0);
  return capacityStatus(committed, capacity);
}
