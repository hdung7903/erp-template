'use client';

import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useI18n } from '@/lib/i18n';
import { formatVnd } from '@/lib/payroll';
import type { PayrollTotalsDto } from '@/services/payroll';

/** Totals of one pay period (from the server, never summed on the client). */
export function PayrollSummary({ totals }: { totals: PayrollTotalsDto }) {
  const { t } = useI18n();
  const cards = [
    { label: t('payroll.totals.employees'), value: String(totals.employees) },
    { label: t('payroll.totals.gross'), value: formatVnd(totals.grossIncome) },
    { label: t('payroll.totals.insurance'), value: formatVnd(totals.insurance) },
    { label: t('payroll.totals.pit'), value: formatVnd(totals.personalIncomeTax) },
    { label: t('payroll.totals.net'), value: formatVnd(totals.netPay), strong: true },
  ];
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5" data-testid="payroll-summary">
      {cards.map((c) => (
        <Card key={c.label} className="py-3">
          <CardHeader className="px-4">
            <CardDescription>{c.label}</CardDescription>
            <CardTitle className={c.strong ? 'text-emerald-600 dark:text-emerald-400' : 'text-lg'}>{c.value}</CardTitle>
          </CardHeader>
        </Card>
      ))}
    </div>
  );
}
