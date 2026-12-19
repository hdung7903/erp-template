import { describe, expect, it } from 'vitest';
import { summarizeProfitability } from '@/lib/billing-report';
import type { ProfitabilityDto } from '@/services/billing';

const row = (o: Partial<ProfitabilityDto>): ProfitabilityDto => ({
  currency: 'VND', rateMissing: false, projectId: 'p', projectKey: 'K', projectName: 'N', clientName: 'C',
  contractType: 'FIXED_PRICE', hours: 1, cost: 0, ...o,
});

describe('summarizeProfitability', () => {
  it('sums converted rows and excludes rows with a missing rate', () => {
    const s = summarizeProfitability([
      row({ revenue: 100, cost: 40, margin: 60 }),
      row({ projectKey: 'X', rateMissing: true, revenue: null, margin: null, cost: 999 }),
    ]);
    expect(s).toMatchObject({ revenue: 100, cost: 40, margin: 60 });
    expect(s.excluded.map((r) => r.projectKey)).toEqual(['X']);
  });
});
