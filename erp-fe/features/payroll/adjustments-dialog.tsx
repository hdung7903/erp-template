'use client';

import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { useI18n } from '@/lib/i18n';
import { queryKeys } from '@/lib/query-keys';
import { formatVnd, periodLabel } from '@/lib/payroll';
import { payrollService, type PayrollPeriodDto, type PayslipDto } from '@/services/payroll';

const selectCls = 'h-9 w-full rounded-md border bg-transparent px-2 text-sm';
const EMPTY = { userId: '', type: 'BONUS' as 'BONUS' | 'DEDUCTION', amount: '', reason: '' };

interface AdjustmentsDialogProps {
  period: PayrollPeriodDto;
  payslips: PayslipDto[];
  canManage: boolean;
  editable: boolean;
}

/** Lists and edits the bonus/deduction lines of a period. The server recalculates a CALCULATED period. */
export function AdjustmentsDialog({ period, payslips, canManage, editable }: AdjustmentsDialogProps) {
  const { t } = useI18n();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(EMPTY);
  const label = periodLabel(period.year, period.month);

  const { data: adjustments = [] } = useQuery({
    queryKey: queryKeys.payroll.adjustments(period.id),
    queryFn: () => payrollService.getAdjustments(period.id),
    enabled: open,
  });
  const invalidate = () => qc.invalidateQueries({ queryKey: queryKeys.payroll.all });

  const add = useMutation({
    mutationFn: () => payrollService.addAdjustment(period.id, {
      userId: form.userId, type: form.type, amount: Number(form.amount), reason: form.reason.trim(),
    }),
    onSuccess: () => {
      toast.success(t('payroll.toast.adjustmentAdded'));
      setForm(EMPTY);
      return invalidate();
    },
  });
  const remove = useMutation({
    mutationFn: (id: string) => payrollService.deleteAdjustment(id),
    onSuccess: () => {
      toast.success(t('payroll.toast.adjustmentDeleted'));
      return invalidate();
    },
  });

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    add.mutate();
  };
  const canEdit = canManage && editable;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">{t('payroll.action.adjustments')}</Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{t('payroll.adj.title', { label })}</DialogTitle>
          <DialogDescription>{t('payroll.adj.desc')}</DialogDescription>
        </DialogHeader>

        {canEdit && payslips.length === 0 && (
          <p className="text-sm text-muted-foreground">{t('payroll.adj.needCalculation')}</p>
        )}
        {canEdit && payslips.length > 0 && (
          <form onSubmit={submit} className="grid gap-3 sm:grid-cols-2" aria-label={t('payroll.adj.add')}>
            <div className="grid gap-1.5">
              <Label htmlFor="adj-user">{t('payroll.adj.employee')}</Label>
              <select id="adj-user" required className={selectCls} value={form.userId}
                onChange={(e) => setForm({ ...form, userId: e.target.value })}>
                <option value="">{t('payroll.adj.pickEmployee')}</option>
                {payslips.map((p) => <option key={p.userId} value={p.userId}>{p.employeeName}</option>)}
              </select>
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="adj-type">{t('payroll.adj.type')}</Label>
              <select id="adj-type" className={selectCls} value={form.type}
                onChange={(e) => setForm({ ...form, type: e.target.value as 'BONUS' | 'DEDUCTION' })}>
                <option value="BONUS">{t('payroll.adj.BONUS')}</option>
                <option value="DEDUCTION">{t('payroll.adj.DEDUCTION')}</option>
              </select>
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="adj-amount">{t('payroll.adj.amount')}</Label>
              <Input id="adj-amount" type="number" min={1} step={1} required value={form.amount}
                onChange={(e) => setForm({ ...form, amount: e.target.value })} />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="adj-reason">{t('payroll.adj.reason')}</Label>
              <Input id="adj-reason" required maxLength={255} value={form.reason}
                onChange={(e) => setForm({ ...form, reason: e.target.value })} />
            </div>
            <div className="sm:col-span-2">
              <Button type="submit" size="sm" disabled={add.isPending}><Plus className="h-4 w-4" /> {t('payroll.adj.add')}</Button>
            </div>
          </form>
        )}

        <ul className="divide-y rounded-md border" data-testid="adjustment-list">
          {adjustments.length === 0 && <li className="p-3 text-sm text-muted-foreground">{t('payroll.adj.none')}</li>}
          {adjustments.map((a) => (
            <li key={a.id} className="flex items-center justify-between gap-3 p-3 text-sm">
              <div>
                <div className="font-medium">{a.employeeName}</div>
                <div className="text-xs text-muted-foreground">{t(a.type === 'BONUS' ? 'payroll.adj.BONUS' : 'payroll.adj.DEDUCTION')} · {a.reason}</div>
              </div>
              <div className="flex items-center gap-2">
                <span className={`font-mono ${a.type === 'DEDUCTION' ? 'text-red-600' : 'text-emerald-600'}`}>
                  {a.type === 'DEDUCTION' ? '-' : '+'}{formatVnd(a.amount)}
                </span>
                {canEdit && (
                  <Button variant="ghost" size="icon" aria-label={t('payroll.adj.delete', { name: a.employeeName })}
                    onClick={() => remove.mutate(a.id)}>
                    <Trash2 className="h-4 w-4" />
                  </Button>
                )}
              </div>
            </li>
          ))}
        </ul>
      </DialogContent>
    </Dialog>
  );
}
