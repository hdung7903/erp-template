'use client';

import { cn } from '@/lib/utils';
import { useI18n } from '@/lib/i18n';
import { formatVnd, periodLabel } from '@/lib/payroll';
import type { PayrollPeriodDto } from '@/services/payroll';
import { PeriodStatusBadge } from './period-status-badge';

interface PeriodListProps {
  periods: PayrollPeriodDto[];
  selectedId: string | null;
  onSelect: (id: string) => void;
}

export function PeriodList({ periods, selectedId, onSelect }: PeriodListProps) {
  const { t } = useI18n();
  if (periods.length === 0) {
    return <p className="p-4 text-sm text-muted-foreground">{t('payroll.noPeriods')}</p>;
  }
  return (
    <ul className="divide-y" aria-label={t('payroll.periods')}>
      {periods.map((p) => (
        <li key={p.id}>
          <button
            type="button"
            onClick={() => onSelect(p.id)}
            aria-current={p.id === selectedId ? 'true' : undefined}
            className={cn(
              'flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-muted/60',
              p.id === selectedId && 'bg-muted',
            )}
          >
            <div>
              <div className="font-medium">{periodLabel(p.year, p.month)}</div>
              <div className="text-xs text-muted-foreground">
                {t('payroll.employeesCount', { n: p.totals.employees })} · {formatVnd(p.totals.netPay)}
              </div>
            </div>
            <PeriodStatusBadge status={p.status} />
          </button>
        </li>
      ))}
    </ul>
  );
}
