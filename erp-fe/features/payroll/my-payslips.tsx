'use client';

import { useState } from 'react';
import { ChevronDown, ChevronRight } from 'lucide-react';
import { useI18n } from '@/lib/i18n';
import { formatVnd, periodLabel } from '@/lib/payroll';
import type { PayslipDto } from '@/services/payroll';
import { PayslipBreakdown } from './payslip-breakdown';
import { PeriodStatusBadge } from './period-status-badge';

/** Employee's own released payslips, newest first; one expands at a time. */
export function MyPayslipList({ payslips, onDownload }: { payslips: PayslipDto[]; onDownload: (p: PayslipDto) => void }) {
  const { t } = useI18n();
  const sorted = [...payslips].sort((a, b) => b.year * 12 + b.month - (a.year * 12 + a.month));
  const [open, setOpen] = useState<string | null>(sorted[0]?.id ?? null);

  if (sorted.length === 0) {
    return <p className="py-12 text-center text-sm text-muted-foreground">{t('payroll.my.empty')}</p>;
  }

  return (
    <ul className="divide-y rounded-md border">
      {sorted.map((p) => {
        const expanded = open === p.id;
        return (
          <li key={p.id}>
            <button
              type="button"
              className="flex w-full items-center gap-3 p-4 text-left hover:bg-muted/50"
              aria-expanded={expanded}
              onClick={() => setOpen(expanded ? null : p.id)}
            >
              {expanded ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
              <span className="flex-1 font-medium">{t('payroll.periodOf', { label: periodLabel(p.year, p.month) })}</span>
              <PeriodStatusBadge status={p.periodStatus} />
              <span className="font-mono tabular-nums font-semibold">{formatVnd(p.netPay)}</span>
            </button>
            {expanded && (
              <div className="border-t bg-muted/20 p-4">
                <PayslipBreakdown payslip={p} onDownload={() => onDownload(p)} />
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
