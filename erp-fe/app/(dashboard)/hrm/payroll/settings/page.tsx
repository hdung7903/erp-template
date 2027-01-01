'use client';

import React, { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertTriangle, Loader2, Plus, Save, Trash2 } from 'lucide-react';
import { toast } from 'sonner';

import { AccessDenied } from '@/components/shared/access-denied';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select';
import { Switch } from '@/components/ui/switch';
import { useAuth } from '@/hooks/use-auth';
import { useDemoLockdown } from '@/hooks/use-demo-lockdown';
import { useI18n } from '@/lib/i18n';
import { queryKeys } from '@/lib/query-keys';
import {
  formBrackets, formToRequest, matchesEmployee, settingsToForm, validateBrackets,
  type SettingsForm, type StandardDaysMode,
} from '@/lib/payroll';
import { payrollService, type PayrollEmployeeDto, type PayrollSettingsDto } from '@/services/payroll';

function Field({ id, label, hint, children }: { id: string; label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      {children}
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

function SettingsEditor({ settings, locked }: { settings: PayrollSettingsDto; locked: boolean }) {
  const { t } = useI18n();
  const qc = useQueryClient();
  const [form, setForm] = useState<SettingsForm>(() => settingsToForm(settings));

  const set = <K extends keyof SettingsForm>(key: K, value: SettingsForm[K]) => setForm((f) => ({ ...f, [key]: value }));
  const setBracket = (i: number, patch: Partial<SettingsForm['brackets'][number]>) =>
    setForm((f) => ({ ...f, brackets: f.brackets.map((b, j) => (j === i ? { ...b, ...patch } : b)) }));

  const bracketError = useMemo(() => validateBrackets(formBrackets(form)), [form]);
  const save = useMutation({
    mutationFn: () => payrollService.updateSettings(formToRequest(form)),
    onSuccess: (s) => {
      toast.success(t('payroll.settings.saved'));
      qc.setQueryData(queryKeys.payroll.settings, s);
    },
  });

  const num = (id: keyof SettingsForm, label: string, hint?: string, step = '1') => (
    <Field id={`ps-${id}`} label={label} hint={hint}>
      <Input
        id={`ps-${id}`}
        type="number"
        inputMode="decimal"
        min={0}
        step={step}
        required
        value={form[id] as string}
        onChange={(e) => set(id, e.target.value as never)}
      />
    </Field>
  );

  return (
    <form
      className="space-y-6"
      onSubmit={(e) => { e.preventDefault(); if (!bracketError && !locked) save.mutate(); }}
      aria-label={t('payroll.settings.title')}
    >
      <Card>
        <CardHeader><CardTitle className="text-base">{t('payroll.settings.days')}</CardTitle></CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-2">
          <Field id="ps-mode" label={t('payroll.settings.mode')}>
            <NativeSelect
              id="ps-mode"
              value={form.standardDaysMode}
              onChange={(e) => set('standardDaysMode', e.target.value as StandardDaysMode)}
            >
              {(['WEEKDAYS', 'MON_TO_SAT', 'FIXED'] as const).map((m) => (
                <NativeSelectOption key={m} value={m}>{t(`payroll.settings.mode.${m}`)}</NativeSelectOption>
              ))}
            </NativeSelect>
          </Field>
          {form.standardDaysMode === 'FIXED' && num('fixedStandardDays', t('payroll.settings.fixedDays'))}
          <div className="flex items-start gap-3 md:col-span-2">
            <Switch
              id="ps-tk"
              checked={form.requireTimekeeping}
              onCheckedChange={(v) => set('requireTimekeeping', v)}
            />
            <div className="grid gap-1">
              <Label htmlFor="ps-tk">{t('payroll.settings.requireTimekeeping')}</Label>
              <p className="text-xs text-muted-foreground">{t('payroll.settings.requireTimekeepingHint')}</p>
            </div>
          </div>
          <div className="md:col-span-2">
            <Field id="ps-unpaid" label={t('payroll.settings.unpaidTypes')} hint={t('payroll.settings.unpaidTypesHint')}>
              <Input id="ps-unpaid" value={form.unpaidLeaveTypes} onChange={(e) => set('unpaidLeaveTypes', e.target.value)} />
            </Field>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="text-base">{t('payroll.settings.insurance')}</CardTitle></CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-3">
          {num('si', t('payroll.settings.si'), undefined, '0.01')}
          {num('hi', t('payroll.settings.hi'), undefined, '0.01')}
          {num('ui', t('payroll.settings.ui'), undefined, '0.01')}
          {num('siCap', t('payroll.settings.siCap'), t('payroll.settings.siCapHint'))}
          {num('uiCap', t('payroll.settings.uiCap'), t('payroll.settings.uiCapHint'))}
          {num('threshold', t('payroll.settings.threshold'), t('payroll.settings.thresholdHint'))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="text-base">{t('payroll.settings.tax')}</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            {num('personal', t('payroll.settings.personal'))}
            {num('dependent', t('payroll.settings.dependent'))}
          </div>
          <fieldset className="space-y-2">
            <legend className="text-sm font-medium">{t('payroll.settings.brackets')}</legend>
            {form.brackets.map((b, i) => {
              const last = i === form.brackets.length - 1;
              return (
                <div key={i} className="flex items-end gap-2">
                  <span className="w-6 pb-2 text-sm text-muted-foreground">{i + 1}</span>
                  <div className="grid flex-1 gap-1">
                    <Label htmlFor={`br-up-${i}`} className="text-xs">{t('payroll.settings.upTo')}</Label>
                    <Input
                      id={`br-up-${i}`}
                      type="number"
                      min={0}
                      placeholder={last ? t('payroll.settings.noLimit') : undefined}
                      value={b.upperBound}
                      onChange={(e) => setBracket(i, { upperBound: e.target.value })}
                    />
                  </div>
                  <div className="grid w-32 gap-1">
                    <Label htmlFor={`br-rate-${i}`} className="text-xs">{t('payroll.settings.rate')}</Label>
                    <Input
                      id={`br-rate-${i}`}
                      type="number"
                      min={0}
                      max={99.99}
                      step="0.01"
                      required
                      value={b.ratePct}
                      onChange={(e) => setBracket(i, { ratePct: e.target.value })}
                    />
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label={t('payroll.settings.removeBracket', { n: i + 1 })}
                    disabled={form.brackets.length <= 1}
                    onClick={() => set('brackets', form.brackets.filter((_, j) => j !== i))}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              );
            })}
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => set('brackets', [...form.brackets, { upperBound: '', ratePct: '' }])}
            >
              <Plus className="h-4 w-4" /> {t('payroll.settings.addBracket')}
            </Button>
            {bracketError && <p role="alert" className="text-sm text-destructive">{t(bracketError)}</p>}
          </fieldset>
        </CardContent>
      </Card>

      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" disabled={locked || save.isPending || bracketError != null}>
          {save.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          {t('payroll.settings.save')}
        </Button>
        {locked && <span className="text-sm text-muted-foreground">{t('lockdown.disabledSection')}</span>}
        {settings.updatedAt && (
          <span className="text-xs text-muted-foreground">
            {t('payroll.settings.updated', {
              when: new Date(settings.updatedAt).toLocaleString(),
              who: settings.updatedBy ?? '-',
            })}
          </span>
        )}
      </div>
    </form>
  );
}

function DependentsRow({ employee }: { employee: PayrollEmployeeDto }) {
  const { t } = useI18n();
  const qc = useQueryClient();
  const [value, setValue] = useState(String(employee.dependents));
  const n = Number(value);
  const valid = Number.isInteger(n) && n >= 0 && n <= 20;
  const save = useMutation({
    mutationFn: () => payrollService.updateDependents(employee.userId, n),
    onSuccess: () => {
      toast.success(t('payroll.settings.dependentsSaved'));
      return qc.invalidateQueries({ queryKey: queryKeys.payroll.employees });
    },
  });
  return (
    <tr className="border-b last:border-0">
      <td className="py-2 pr-4">
        <div className="font-medium">{employee.fullName}</div>
        <div className="text-xs text-muted-foreground">{employee.email}</div>
      </td>
      <td className="py-2 pr-2">
        <Input
          type="number"
          min={0}
          max={20}
          className="w-24"
          aria-label={`${t('payroll.settings.dependentsCol')}: ${employee.fullName}`}
          value={value}
          onChange={(e) => setValue(e.target.value)}
        />
      </td>
      <td className="py-2 text-right">
        <Button
          type="button"
          size="sm"
          variant="outline"
          aria-label={t('payroll.settings.saveDependents', { name: employee.fullName })}
          disabled={!valid || n === employee.dependents || save.isPending}
          onClick={() => save.mutate()}
        >
          <Save className="h-4 w-4" />
        </Button>
      </td>
    </tr>
  );
}

function DependentsCard() {
  const { t } = useI18n();
  const [q, setQ] = useState('');
  const { data: employees = [], isPending } = useQuery({
    queryKey: queryKeys.payroll.employees,
    queryFn: payrollService.getEmployees,
  });
  const shown = employees.filter((e) => matchesEmployee({ employeeName: e.fullName, employeeEmail: e.email }, q));
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">{t('payroll.settings.dependents')}</CardTitle>
        <CardDescription>{t('payroll.settings.dependentsHint')}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <Input placeholder={t('payroll.search')} aria-label={t('payroll.search')} value={q} onChange={(e) => setQ(e.target.value)} />
        {isPending ? (
          <Loader2 className="mx-auto h-5 w-5 animate-spin text-muted-foreground" />
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b text-left text-muted-foreground">
                <th className="py-2 font-medium">{t('payroll.col.employee')}</th>
                <th className="py-2 font-medium">{t('payroll.settings.dependentsCol')}</th>
                <th className="py-2" />
              </tr>
            </thead>
            <tbody>
              {shown.map((e) => <DependentsRow key={`${e.userId}:${e.dependents}`} employee={e} />)}
            </tbody>
          </table>
        )}
      </CardContent>
    </Card>
  );
}

export default function PayrollSettingsPage() {
  const { t } = useI18n();
  const { hasPermission } = useAuth();
  const { locked } = useDemoLockdown();
  const allowed = hasPermission('PAYROLL_MANAGE');
  const { data: settings, isPending } = useQuery({
    queryKey: queryKeys.payroll.settings,
    queryFn: payrollService.getSettings,
    enabled: allowed,
  });

  if (!allowed) return <AccessDenied what={t('payroll.settings.what')} />;

  return (
    <div className="mx-auto max-w-4xl space-y-6 p-4 md:p-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">{t('payroll.settings.title')}</h1>
        <p className="text-sm text-muted-foreground">{t('payroll.settings.subtitle')}</p>
      </div>
      <Alert variant="destructive">
        <AlertTriangle className="h-4 w-4" />
        <AlertTitle>{t('payroll.settings.legalTitle')}</AlertTitle>
        <AlertDescription>{t('payroll.settings.legal')}</AlertDescription>
      </Alert>
      {isPending || !settings ? (
        <Loader2 className="mx-auto h-6 w-6 animate-spin text-muted-foreground" />
      ) : (
        <SettingsEditor key={settings.updatedAt ?? 'initial'} settings={settings} locked={locked} />
      )}
      <DependentsCard />
    </div>
  );
}
