import type { ProfitabilityDto } from '@/services/billing';

/** Sums the VND report; rows lacking an exchange rate are excluded and reported separately. */
export function summarizeProfitability(rows: ProfitabilityDto[]) {
  const ok = rows.filter((r) => !r.rateMissing && r.revenue != null && r.margin != null);
  return {
    revenue: ok.reduce((a, r) => a + (r.revenue ?? 0), 0),
    cost: ok.reduce((a, r) => a + r.cost, 0),
    margin: ok.reduce((a, r) => a + (r.margin ?? 0), 0),
    excluded: rows.filter((r) => r.rateMissing),
  };
}
