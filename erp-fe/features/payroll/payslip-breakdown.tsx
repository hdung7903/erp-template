'use client';

import { AlertTriangle, Download } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useI18n } from '@/lib/i18n';
import { formatDays, formatVnd, toPercent, warningKey } from '@/lib/payroll';
import type { PayslipDto } from '@/services/payroll';

function Row({ label, value, strong, muted }: { label: string; value: string; strong?: boolean; muted?: boolean }) {
  return (
    <div className={`flex justify-between gap-4 py-1 text-sm ${muted ? 'text-muted-foreground' : ''} ${strong ? 'font-semibold' : ''}`}>
      <span>{label}</span>
      <span className="font-mono tabular-nums">{value}</span>
    </div>
  );
}

const dmy = (iso: string) => {
  const [y, m, d] = iso.split('-');
  return `${d}/${m}/${y}`;
};

/** Full breakdown of one payslip, shared by the HR review table and "My payslips". */
export function PayslipBreakdown({ payslip: p, onDownload }: { payslip: PayslipDto; onDownload?: () => void }) {
  const { t } = useI18n();
  const bonuses = p.adjustments.filter((a) => a.type === 'BONUS');
  const deductions = p.adjustments.filter((a) => a.type === 'DEDUCTION');
  const warnings = p.warnings.map(warningKey).filter((k): k is NonNullable<typeof k> => k != null);

  return (
    <div className="grid gap-6 md:grid-cols-2" data-testid="payslip-breakdown">
      <div>
        <Row label={t('payroll.b.contract')} value={p.contractCode ?? '-'} muted />
        <Row label={t('payroll.b.baseSalary')} value={formatVnd(p.baseSalary)} muted />
        <p className="pb-2 text-xs text-muted-foreground">
          {t('payroll.b.daysDetail', {
            payable: formatDays(p.payableDays),
            standard: formatDays(p.standardDays),
            worked: formatDays(p.workedDays),
            paid: formatDays(p.paidLeaveDays),
            unpaid: formatDays(p.unpaidLeaveDays),
          })}
        </p>
        <h4 className="mt-2 border-b pb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">{t('payroll.b.income')}</h4>
        <Row label={t('payroll.b.proratedSalary')} value={formatVnd(p.proratedSalary)} />
        {p.allowances.map((a) => (
          <Row key={a.name} label={t('payroll.b.allowance', { name: a.name })} value={formatVnd(a.amount)} />
        ))}
        {bonuses.map((a) => (
          <Row key={a.id} label={t('payroll.b.bonus', { reason: a.reason })} value={formatVnd(a.amount)} />
        ))}
        <Row label={t('payroll.b.gross')} value={formatVnd(p.grossIncome)} strong />

        {p.segments.length > 1 && (
          <div className="mt-3">
            <h4 className="text-xs font-semibold text-muted-foreground">{t('payroll.b.segments')}</h4>
            <ul className="mt-1 space-y-0.5 text-xs text-muted-foreground">
              {p.segments.map((s) => (
                <li key={`${s.from}-${s.to}`}>
                  {t('payroll.b.segmentRow', { from: dmy(s.from), to: dmy(s.to), salary: formatVnd(s.basicSalary), days: formatDays(s.payableDays) })}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
      <div>
        <h4 className="border-b pb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">{t('payroll.b.deductions')}</h4>
        <Row label={t('payroll.b.insuranceSalary')} value={formatVnd(p.insuranceSalary)} muted />
        <Row label={t('payroll.b.si')} value={formatVnd(p.socialInsurance)} />
        <Row label={t('payroll.b.hi')} value={formatVnd(p.healthInsurance)} />
        <Row label={t('payroll.b.ui')} value={formatVnd(p.unemploymentInsurance)} />
        <Row label={t('payroll.b.family', { n: p.dependents })} value={formatVnd(p.familyDeduction)} muted />
        <Row label={t('payroll.b.assessable')} value={formatVnd(p.assessableIncome)} muted />
        <Row label={t('payroll.b.pit')} value={formatVnd(p.personalIncomeTax)} />
        {p.taxSlices.length > 0 && (
          <ul className="pb-1 text-xs text-muted-foreground" aria-label={t('payroll.b.taxSlices')}>
            {p.taxSlices.map((s) => (
              <li key={s.from} className="flex justify-between">
                <span>{t('payroll.b.sliceRow', { rate: toPercent(s.rate), amount: formatVnd(s.taxableAmount) })}</span>
                <span className="font-mono">{formatVnd(s.tax)}</span>
              </li>
            ))}
          </ul>
        )}
        {deductions.map((a) => (
          <Row key={a.id} label={t('payroll.b.deduction', { reason: a.reason })} value={formatVnd(a.amount)} />
        ))}
        <div className="mt-2 rounded-md bg-emerald-50 px-3 py-2 dark:bg-emerald-950/40">
          <Row label={t('payroll.b.net')} value={formatVnd(p.netPay)} strong />
        </div>
        {warnings.length > 0 && (
          <ul className="mt-3 space-y-1" role="list">
            {warnings.map((k) => (
              <li key={k} className="flex items-start gap-1.5 text-xs text-amber-700 dark:text-amber-400">
                <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                {t(k)}
              </li>
            ))}
          </ul>
        )}
        {onDownload && (
          <Button variant="outline" size="sm" className="mt-3" onClick={onDownload}>
            <Download className="h-4 w-4" /> {t('payroll.b.downloadPdf')}
          </Button>
        )}
      </div>
    </div>
  );
}
