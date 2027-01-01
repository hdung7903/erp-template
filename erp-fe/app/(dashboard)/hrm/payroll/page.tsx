'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Calculator, CheckCircle2, Download, Loader2, Plus, RotateCcw, Settings2, Trash2, Wallet } from 'lucide-react';
import { toast } from 'sonner';

import { AccessDenied } from '@/components/shared/access-denied';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useAuth } from '@/hooks/use-auth';
import { useI18n } from '@/lib/i18n';
import { queryKeys } from '@/lib/query-keys';
import { allowedActions, isLocked, preparedBy, parseMonthInput, periodLabel, suggestNextPeriod, toMonthInput } from '@/lib/payroll';
import { payrollService, type PayrollPeriodDto } from '@/services/payroll';
import { AdjustmentsDialog } from '@/features/payroll/adjustments-dialog';
import { ConfirmAction } from '@/features/payroll/confirm-action';
import { PayrollSummary } from '@/features/payroll/payroll-summary';
import { PayslipReviewTable } from '@/features/payroll/payslip-review-table';
import { PeriodList } from '@/features/payroll/period-list';
import { PeriodStatusBadge } from '@/features/payroll/period-status-badge';

function CreatePeriodForm({ periods, onCreated }: { periods: PayrollPeriodDto[]; onCreated: (id: string) => void }) {
  const { t } = useI18n();
  const qc = useQueryClient();
  const [month, setMonth] = useState(() => toMonthInput(suggestNextPeriod(periods)));
  const create = useMutation({
    mutationFn: () => {
      const p = parseMonthInput(month);
      if (!p) throw new Error('invalid month');
      return payrollService.createPeriod(p.year, p.month);
    },
    onSuccess: (p) => {
      toast.success(t('payroll.toast.created'));
      onCreated(p.id);
      return qc.invalidateQueries({ queryKey: queryKeys.payroll.periods });
    },
  });
  return (
    <form
      className="flex items-end gap-2 border-b p-4"
      onSubmit={(e) => { e.preventDefault(); create.mutate(); }}
      aria-label={t('payroll.newPeriod')}
    >
      <div className="grid flex-1 gap-1.5">
        <Label htmlFor="new-period">{t('payroll.newPeriod')}</Label>
        <Input id="new-period" type="month" required value={month} onChange={(e) => setMonth(e.target.value)} />
      </div>
      <Button type="submit" disabled={create.isPending || !parseMonthInput(month)}>
        <Plus className="h-4 w-4" /> {t('payroll.create')}
      </Button>
    </form>
  );
}

function PeriodDetail({ period, canManage, onDeleted }: { period: PayrollPeriodDto; canManage: boolean; onDeleted: () => void }) {
  const { t } = useI18n();
  const qc = useQueryClient();
  const label = periodLabel(period.year, period.month);
  const actions = canManage ? allowedActions(period.status) : [];
  const { data: payslips = [], isPending } = useQuery({
    queryKey: queryKeys.payroll.payslips(period.id),
    queryFn: () => payrollService.getPayslips(period.id),
  });
  const { user } = useAuth();
  const { data: adjustments = [] } = useQuery({
    queryKey: queryKeys.payroll.adjustments(period.id),
    queryFn: () => payrollService.getAdjustments(period.id),
    enabled: actions.includes('approve'),
  });
  const selfPrepared = actions.includes('approve') && preparedBy(period, adjustments, user?.email);
  const invalidate = () => qc.invalidateQueries({ queryKey: queryKeys.payroll.all });
  // apiFetch already toasts failures (e.g. 409 on a stale transition), so mutations only handle success.
  const transition = useMutation({
    mutationFn: async (action: 'calculate' | 'reopen' | 'approve' | 'pay' | 'delete'): Promise<unknown> => {
      switch (action) {
        case 'calculate': return payrollService.calculate(period.id);
        case 'reopen': return payrollService.reopen(period.id);
        case 'approve': return payrollService.approve(period.id);
        case 'pay': return payrollService.markPaid(period.id);
        case 'delete': return payrollService.deletePeriod(period.id);
      }
    },
    onSuccess: (_data, action) => {
      const key = {
        calculate: 'payroll.toast.calculated', reopen: 'payroll.toast.reopened', approve: 'payroll.toast.approved',
        pay: 'payroll.toast.paid', delete: 'payroll.toast.deleted',
      } as const;
      toast.success(t(key[action]));
      if (action === 'delete') onDeleted();
      return invalidate();
    },
  });
  const busy = transition.isPending;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <h2 className="text-xl font-semibold">{t('payroll.periodOf', { label })}</h2>
          <PeriodStatusBadge status={period.status} />
        </div>
        <div className="flex flex-wrap gap-2">
          {actions.includes('calculate') && (
            <Button size="sm" onClick={() => transition.mutate('calculate')} disabled={busy}>
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Calculator className="h-4 w-4" />}
              {t(period.status === 'DRAFT' ? 'payroll.action.calculate' : 'payroll.action.recalculate')}
            </Button>
          )}
          <AdjustmentsDialog period={period} payslips={payslips} canManage={canManage} editable={actions.includes('adjust')} />
          {actions.includes('approve') && (
            <ConfirmAction title={t('payroll.confirm.approveTitle', { label })} description={t('payroll.confirm.approveDesc')}
              onConfirm={() => transition.mutate('approve')}>
              <Button size="sm" variant="default" disabled={busy || selfPrepared} title={selfPrepared ? t('payroll.selfApproveBlocked') : undefined}>
                <CheckCircle2 className="h-4 w-4" /> {t('payroll.action.approve')}
              </Button>
            </ConfirmAction>
          )}
          {actions.includes('pay') && (
            <ConfirmAction title={t('payroll.confirm.payTitle', { label })} description={t('payroll.confirm.payDesc')}
              onConfirm={() => transition.mutate('pay')}>
              <Button size="sm" disabled={busy}><Wallet className="h-4 w-4" /> {t('payroll.action.pay')}</Button>
            </ConfirmAction>
          )}
          {actions.includes('reopen') && (
            <ConfirmAction title={t('payroll.confirm.reopenTitle', { label })} description={t('payroll.confirm.reopenDesc')}
              onConfirm={() => transition.mutate('reopen')}>
              <Button size="sm" variant="outline" disabled={busy}><RotateCcw className="h-4 w-4" /> {t('payroll.action.reopen')}</Button>
            </ConfirmAction>
          )}
          {payslips.length > 0 && (
            <Button size="sm" variant="outline" onClick={() => payrollService.exportPeriod(period.id).catch(() => undefined)}>
              <Download className="h-4 w-4" /> {t('payroll.action.export')}
            </Button>
          )}
          {actions.includes('delete') && (
            <ConfirmAction title={t('payroll.confirm.deleteTitle', { label })} description={t('payroll.confirm.deleteDesc')}
              onConfirm={() => transition.mutate('delete')}>
              <Button size="sm" variant="ghost" className="text-red-600" disabled={busy}><Trash2 className="h-4 w-4" /> {t('payroll.action.delete')}</Button>
            </ConfirmAction>
          )}
        </div>
      </div>

      {period.status === 'CALCULATED' && period.calculatedBy && (
        <p className="text-sm text-muted-foreground">
          {t('payroll.calculatedBy', { who: period.calculatedBy })}.
          {selfPrepared && <> {t('payroll.selfApproveBlocked')}</>}
        </p>
      )}

      {isLocked(period.status) && (
        <p className="text-sm text-muted-foreground">
          {t('payroll.locked')}
          {period.approvedBy && <> {t('payroll.approvedBy', { who: period.approvedBy })}.</>}
          {period.paidBy && <> {t('payroll.paidBy', { who: period.paidBy })}.</>}
        </p>
      )}

      <PayrollSummary totals={period.totals} />

      {isPending ? (
        <div className="flex justify-center py-10"><Loader2 className="h-5 w-5 animate-spin" /></div>
      ) : period.status === 'DRAFT' ? (
        <Card><CardContent className="py-8 text-center text-sm text-muted-foreground">{t('payroll.notCalculated')}</CardContent></Card>
      ) : (
        <PayslipReviewTable payslips={payslips} onDownload={(id) => payrollService.downloadPayslip(id).catch(() => undefined)} />
      )}
    </div>
  );
}

export default function PayrollPage() {
  const { t } = useI18n();
  const { hasPermission } = useAuth();
  const canView = hasPermission('PAYROLL_VIEW');
  const canManage = hasPermission('PAYROLL_MANAGE');
  const [selected, setSelected] = useState<string | null>(null);
  const { data: periods = [], isPending } = useQuery({
    queryKey: queryKeys.payroll.periods,
    queryFn: () => payrollService.getPeriods(),
    enabled: canView,
  });

  if (!canView) return <AccessDenied what={t('payroll.salaries')} />;
  const current = periods.find((p) => p.id === selected) ?? periods[0] ?? null;

  return (
    <div className="space-y-6 p-4 md:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{t('payroll.title')}</h1>
          <p className="text-sm text-muted-foreground">{t('payroll.subtitle')}</p>
        </div>
        {canManage && (
          <Button variant="outline" size="sm" asChild>
            <Link href="/hrm/payroll/settings"><Settings2 className="h-4 w-4" /> {t('nav.payrollSettings')}</Link>
          </Button>
        )}
      </div>
      <div className="grid gap-6 lg:grid-cols-[280px_1fr]">
        <Card className="h-fit gap-0 py-0">
          <CardHeader className="border-b px-4 py-3">
            <CardTitle className="text-base">{t('payroll.periods')}</CardTitle>
            <CardDescription className="sr-only">{t('payroll.subtitle')}</CardDescription>
          </CardHeader>
          {canManage && !isPending && <CreatePeriodForm key={periods.length} periods={periods} onCreated={setSelected} />}
          {isPending
            ? <div className="flex justify-center py-6"><Loader2 className="h-5 w-5 animate-spin" /></div>
            : <PeriodList periods={periods} selectedId={current?.id ?? null} onSelect={setSelected} />}
        </Card>
        <div>
          {current
            ? <PeriodDetail key={current.id} period={current} canManage={canManage} onDeleted={() => setSelected(null)} />
            : !isPending && <p className="text-sm text-muted-foreground">{t('payroll.selectPeriod')}</p>}
        </div>
      </div>
    </div>
  );
}
