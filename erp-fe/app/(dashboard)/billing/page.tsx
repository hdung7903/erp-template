'use client';

import { AccessDenied } from '@/components/shared/access-denied';
import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { format } from 'date-fns';
import { AlertTriangle, Download, Loader2, Plus, Trash2, TrendingDown, TrendingUp } from 'lucide-react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { summarizeProfitability } from '@/lib/billing-report';
import { useAuth } from '@/hooks/use-auth';
import { projectService, type ProjectDto } from '@/services/project';
import {
  billingService,
  type ClientDto,
  type ContractDto,
  type ExchangeRateDto,
  type ProfitabilityDto,
} from '@/services/billing';
import { useI18n } from '@/lib/i18n';
import { lazyLabels } from '@/lib/i18n/runtime';

const vnd = (v?: number | null) =>
  v == null ? '—' : Number(v).toLocaleString('vi-VN', { style: 'currency', currency: 'VND', maximumFractionDigits: 0 });
const money = (v: number | null | undefined, cur = 'VND') =>
  v == null ? '—' : cur === 'VND' ? vnd(v) : `${Number(v).toLocaleString('vi-VN')} ${cur}`;
const CURRENCIES = ['VND', 'USD', 'EUR', 'JPY', 'SGD'];
const dmy = (d?: string) => (d ? format(new Date(`${d}T00:00:00`), 'dd/MM/yyyy') : '—');
const selectCls = 'h-9 rounded-md border bg-transparent px-2 text-sm';
const TYPE_LABEL: Record<string, string> = lazyLabels(
  { FIXED_PRICE: 'label.billing.type.FIXED_PRICE' },
  { TIME_MATERIALS: 'T&M' },
);
const STATUS_LABEL: Record<string, string> = lazyLabels({
  PLANNED: 'label.billing.status.PLANNED',
  INVOICED: 'label.billing.status.INVOICED',
  PAID: 'label.billing.status.PAID',
});

const BILLING_KEYS = {
  profitability: ['billing', 'profitability'],
  rates: ['billing', 'exchange-rates'],
  clients: ['billing', 'clients'],
  contracts: ['billing', 'contracts'],
  projects: ['billing', 'projects'],
} as const;

/** Any billing write can change every tab (profitability sums contracts, rates and clients). */
function useInvalidateBilling() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: ['billing'] });
}

function Profitability() {
  const { t: tl } = useI18n();
  const { data, isPending } = useQuery({
    queryKey: BILLING_KEYS.profitability,
    queryFn: () => billingService.getProfitability(),
  });
  const rows: ProfitabilityDto[] = data ?? [];

  if (isPending) return <div className="flex justify-center py-10"><Loader2 className="h-5 w-5 animate-spin" /></div>;
  const totals = summarizeProfitability(rows);
  return (
    <div className="space-y-4">
      {totals.excluded.length > 0 && (
        <div role="alert" className="flex items-start gap-2 rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <div>
            {tl('billing.missingRateExcluded', { n: totals.excluded.length })}
            <ul className="list-disc pl-5">
              {totals.excluded.map((r) => <li key={r.projectId}>{r.projectKey}: {r.rateWarning}</li>)}
            </ul>
          </div>
        </div>
      )}
      <div className="grid gap-4 md:grid-cols-3">
        <Card><CardHeader><CardDescription>{tl('billing.recognizedRevenue')}</CardDescription><CardTitle>{vnd(totals.revenue)}</CardTitle></CardHeader></Card>
        <Card><CardHeader><CardDescription>{tl('billing.laborCost')}</CardDescription><CardTitle>{vnd(totals.cost)}</CardTitle></CardHeader></Card>
        <Card><CardHeader><CardDescription>{tl('billing.grossProfit')}</CardDescription>
          <CardTitle className={totals.margin < 0 ? 'text-red-600' : 'text-emerald-600'}>{vnd(totals.margin)}</CardTitle></CardHeader></Card>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>{tl('billing.profitByProject')}</CardTitle>
          <CardDescription>
            {tl('billing.allAmountsAreConverted')}
          </CardDescription>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{tl('dashboard.projects')}</TableHead><TableHead>{tl('billing.client')}</TableHead><TableHead>{tl('common.type')}</TableHead>
                <TableHead className="text-right">{tl('common.hours')}</TableHead><TableHead className="text-right">{tl('billing.revenueVnd')}</TableHead>
                <TableHead className="text-right">{tl('common.cost')}</TableHead><TableHead className="text-right">{tl('billing.profit')}</TableHead>
                <TableHead className="text-right">{tl('billing.margin')}</TableHead><TableHead className="text-right">{tl('common.receivable')}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.length === 0 && (
                <TableRow><TableCell colSpan={9} className="text-center text-zinc-500">{tl('billing.noContractsYet')}</TableCell></TableRow>
              )}
              {rows.map((r) => {
                const loss = (r.margin ?? 0) < 0;
                const missing = r.rateMissing;
                return (
                  <TableRow key={r.projectId}>
                    <TableCell className="font-medium">{r.projectKey}<div className="text-xs text-zinc-500">{r.projectName}</div></TableCell>
                    <TableCell>{r.clientName}</TableCell>
                    <TableCell>{r.contractType.split('+').map((t) => TYPE_LABEL[t] ?? t).join(' + ')}</TableCell>
                    <TableCell className="text-right font-mono">{Number(r.hours).toLocaleString('vi-VN')}h</TableCell>
                    <TableCell className="text-right font-mono">{missing ? <span title={r.rateWarning ?? ''} className="text-amber-600">{tl('billing.missingExchangeRate')}</span> : vnd(r.revenue)}</TableCell>
                    <TableCell className="text-right font-mono">{vnd(r.cost)}</TableCell>
                    <TableCell className={`text-right font-mono font-semibold ${loss ? 'text-red-600' : 'text-emerald-600'}`}>
                      <span className="inline-flex items-center gap-1">
                        {loss ? <TrendingDown className="h-3.5 w-3.5" /> : <TrendingUp className="h-3.5 w-3.5" />}
                        {vnd(r.margin)}
                      </span>
                    </TableCell>
                    <TableCell className="text-right font-mono">{r.marginPercent == null ? '—' : `${r.marginPercent}%`}</TableCell>
                    <TableCell className="text-right font-mono">{(r.outstanding ?? 0) > 0 ? vnd(r.outstanding) : '—'}</TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}

function Rates({ canManage }: { canManage: boolean }) {
  const { t: tl } = useI18n();
  const invalidate = useInvalidateBilling();
  const [form, setForm] = useState({ currency: 'USD', rateDate: format(new Date(), 'yyyy-MM-dd'), rate: '' });
  const { data: rates = [] as ExchangeRateDto[] } = useQuery({
    queryKey: BILLING_KEYS.rates,
    queryFn: () => billingService.getExchangeRates(),
  });
  // apiFetch already toasts failures, so the mutations swallow the rejection.
  const create = useMutation({
    mutationFn: () => billingService.createExchangeRate({ currency: form.currency, rateDate: form.rateDate, rateToVnd: Number(form.rate) }),
    onSuccess: () => {
      setForm((f) => ({ ...f, rate: '' }));
      toast.success(tl('billing.exchangeRateAdded'));
      return invalidate();
    },
  });
  const del = useMutation({
    mutationFn: (id: string) => billingService.deleteExchangeRate(id),
    onSuccess: invalidate,
  });

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    create.mutate();
  };
  const remove = (id: string) => del.mutate(id);

  return (
    <div className="space-y-4">
      {canManage && (
        <Card>
          <CardHeader>
            <CardTitle>{tl('billing.addExchangeRate')}</CardTitle>
            <CardDescription>{tl('billing.1UnitOfForeign')}</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={submit} className="grid gap-3 md:grid-cols-4 items-end">
              <div className="grid gap-1.5"><Label htmlFor="r-cur">{tl('billing.currency')}</Label>
                <select id="r-cur" className={selectCls} value={form.currency} onChange={(e) => setForm({ ...form, currency: e.target.value })}>
                  {CURRENCIES.filter((c) => c !== 'VND').map((c) => <option key={c} value={c}>{c}</option>)}
                </select></div>
              <div className="grid gap-1.5"><Label htmlFor="r-date">{tl('common.effectiveDate')}</Label>
                <Input id="r-date" type="date" required value={form.rateDate} onChange={(e) => setForm({ ...form, rateDate: e.target.value })} /></div>
              <div className="grid gap-1.5"><Label htmlFor="r-rate">{tl('billing.vnd1Unit')}</Label>
                <Input id="r-rate" type="number" min={0} step="any" required value={form.rate} onChange={(e) => setForm({ ...form, rate: e.target.value })} /></div>
              <Button type="submit"><Plus className="h-4 w-4" /> {tl('common.add')}</Button>
            </form>
          </CardContent>
        </Card>
      )}
      <Card>
        <CardContent className="pt-6">
          <Table>
            <TableHeader><TableRow>
              <TableHead>{tl('billing.currency')}</TableHead><TableHead>{tl('common.effectiveDate')}</TableHead>
              <TableHead className="text-right">{tl('billing.vnd1Unit')}</TableHead>{canManage && <TableHead className="w-10" />}
            </TableRow></TableHeader>
            <TableBody>
              {rates.length === 0 && (
                <TableRow><TableCell colSpan={4} className="text-center text-zinc-500">{tl('billing.noExchangeRatesYet')}</TableCell></TableRow>
              )}
              {rates.map((r) => (
                <TableRow key={r.id}>
                  <TableCell className="font-medium">{r.currency}</TableCell>
                  <TableCell>{dmy(r.rateDate)}</TableCell>
                  <TableCell className="text-right font-mono">{Number(r.rateToVnd).toLocaleString('vi-VN')}</TableCell>
                  {canManage && (
                    <TableCell><Button variant="ghost" size="icon" onClick={() => remove(r.id)} aria-label={tl('billing.deleteExchangeRate')}><Trash2 className="h-4 w-4" /></Button></TableCell>
                  )}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}

function Clients({ canManage }: { canManage: boolean }) {
  const { t: tl } = useI18n();
  const invalidate = useInvalidateBilling();
  const [form, setForm] = useState({ name: '', contactPerson: '', email: '', phone: '', taxCode: '' });
  const { data: clients = [] as ClientDto[] } = useQuery({
    queryKey: BILLING_KEYS.clients,
    queryFn: () => billingService.getClients(),
  });
  const create = useMutation({
    mutationFn: () => billingService.createClient({
      name: form.name,
      contactPerson: form.contactPerson || undefined,
      email: form.email || undefined,
      phone: form.phone || undefined,
      taxCode: form.taxCode || undefined,
    }),
    onSuccess: () => {
      setForm({ name: '', contactPerson: '', email: '', phone: '', taxCode: '' });
      toast.success(tl('billing.clientAdded'));
      return invalidate();
    },
  });
  const del = useMutation({
    mutationFn: (id: string) => billingService.deleteClient(id),
    onSuccess: invalidate,
  });

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    create.mutate();
  };
  const remove = (id: string) => del.mutate(id);

  return (
    <div className="space-y-4">
      {canManage && (
        <Card>
          <CardHeader><CardTitle>{tl('billing.addClient')}</CardTitle></CardHeader>
          <CardContent>
            <form onSubmit={submit} className="grid gap-3 md:grid-cols-6 items-end">
              {([['name', tl('billing.companyName')], ['contactPerson', tl('billing.contactPerson')], ['email', 'Email'], ['phone', tl('billing.phone')], ['taxCode', tl('billing.taxId')]] as const).map(([k, label]) => (
                <div key={k} className="grid gap-1.5">
                  <Label htmlFor={`c-${k}`}>{label}</Label>
                  <Input id={`c-${k}`} value={form[k]} required={k === 'name'}
                    onChange={(e) => setForm({ ...form, [k]: e.target.value })} />
                </div>
              ))}
              <Button type="submit"><Plus className="h-4 w-4" /> {tl('common.add')}</Button>
            </form>
          </CardContent>
        </Card>
      )}
      <Card>
        <CardContent className="pt-6">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{tl('billing.client')}</TableHead><TableHead>{tl('billing.contact')}</TableHead><TableHead>{tl('billing.taxIdShort')}</TableHead>
                <TableHead className="text-right">{tl('header.contracts')}</TableHead>{canManage && <TableHead className="w-10" />}
              </TableRow>
            </TableHeader>
            <TableBody>
              {clients.map((c) => (
                <TableRow key={c.id}>
                  <TableCell className="font-medium">{c.name}</TableCell>
                  <TableCell className="text-sm">{[c.contactPerson, c.email, c.phone].filter(Boolean).join(' · ') || '—'}</TableCell>
                  <TableCell>{c.taxCode ?? '—'}</TableCell>
                  <TableCell className="text-right">{c.contractCount}</TableCell>
                  {canManage && (
                    <TableCell>
                      <Button variant="ghost" size="icon" onClick={() => remove(c.id)} aria-label={tl('billing.deleteClient')}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  )}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}

function Contracts({ canManage }: { canManage: boolean }) {
  const { t: tl } = useI18n();
  const invalidate = useInvalidateBilling();
  const [form, setForm] = useState({ clientId: '', projectId: '', name: '', type: 'FIXED_PRICE', value: '', currency: 'VND' });
  const [ms, setMs] = useState<Record<string, { name: string; amount: string }>>({});

  const { data: contracts = [] as ContractDto[] } = useQuery({
    queryKey: BILLING_KEYS.contracts,
    queryFn: () => billingService.getContracts(),
  });
  const { data: clients = [] as ClientDto[] } = useQuery({
    queryKey: BILLING_KEYS.clients,
    queryFn: () => billingService.getClients(),
  });
  const { data: projects = [] as ProjectDto[] } = useQuery({
    queryKey: BILLING_KEYS.projects,
    queryFn: async () => (await projectService.getProjects(0, 100)).content,
  });

  // Every contract/milestone write runs through here: toasted by apiFetch on failure, refetch on success.
  const write = useMutation({
    mutationFn: (fn: () => Promise<unknown>) => fn(),
    onSuccess: invalidate,
  });
  const guard = (fn: () => Promise<unknown>) => write.mutateAsync(fn).catch(() => undefined);

  const create = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.clientId || !form.projectId) { toast.error(tl('billing.selectAClientAnd')); return; }
    const fixed = form.type === 'FIXED_PRICE';
    guard(() => billingService.createContract({
      clientId: form.clientId, projectId: form.projectId, name: form.name, contractType: form.type as 'FIXED_PRICE' | 'TIME_MATERIALS',
      currency: form.currency, fixedValue: fixed ? Number(form.value) : undefined, hourlyRate: fixed ? undefined : Number(form.value),
    }));
  };

  return (
    <div className="space-y-4">
      {canManage && (
        <Card>
          <CardHeader><CardTitle>{tl('billing.addContract')}</CardTitle></CardHeader>
          <CardContent>
            <form onSubmit={create} className="grid gap-3 md:grid-cols-7 items-end">
              <div className="grid gap-1.5"><Label htmlFor="k-client">{tl('billing.client')}</Label>
                <select id="k-client" className={selectCls} value={form.clientId} onChange={(e) => setForm({ ...form, clientId: e.target.value })}>
                  <option value="">—</option>{clients.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select></div>
              <div className="grid gap-1.5"><Label htmlFor="k-project">{tl('dashboard.projects')}</Label>
                <select id="k-project" className={selectCls} value={form.projectId} onChange={(e) => setForm({ ...form, projectId: e.target.value })}>
                  <option value="">—</option>{projects.map((p) => <option key={p.id} value={p.id}>{p.projectKey}</option>)}
                </select></div>
              <div className="grid gap-1.5"><Label htmlFor="k-name">{tl('billing.contractName')}</Label>
                <Input id="k-name" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
              <div className="grid gap-1.5"><Label htmlFor="k-type">{tl('common.type')}</Label>
                <select id="k-type" className={selectCls} value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
                  <option value="FIXED_PRICE">{tl('billing.fixedPrice')}</option><option value="TIME_MATERIALS">T&amp;M</option>
                </select></div>
              <div className="grid gap-1.5"><Label htmlFor="k-value">{form.type === 'FIXED_PRICE' ? tl('billing.value') : tl('billing.hourlyRate')}</Label>
                <Input id="k-value" type="number" min={0} required value={form.value} onChange={(e) => setForm({ ...form, value: e.target.value })} /></div>
              <div className="grid gap-1.5"><Label htmlFor="k-cur">{tl('billing.currency')}</Label>
                <select id="k-cur" className={selectCls} value={form.currency} onChange={(e) => setForm({ ...form, currency: e.target.value })}>
                  {CURRENCIES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select></div>
              <Button type="submit"><Plus className="h-4 w-4" /> {tl('common.add')}</Button>
            </form>
          </CardContent>
        </Card>
      )}
      {contracts.map((c) => {
        const draft = ms[c.id] ?? { name: '', amount: '' };
        return (
          <Card key={c.id}>
            <CardHeader className="flex flex-row items-start justify-between space-y-0">
              <div>
                <CardTitle className="text-base">{c.name}</CardTitle>
                <CardDescription>
                  {c.clientName} · {c.projectKey} · {TYPE_LABEL[c.contractType]} ·{' '}
                  {c.contractType === 'FIXED_PRICE' ? money(c.fixedValue, c.currency) : tl('billing.hour', { n1: money(c.hourlyRate, c.currency) })}
                </CardDescription>
              </div>
              {canManage && (
                <Button variant="ghost" size="icon" onClick={() => guard(() => billingService.deleteContract(c.id))} aria-label={tl('billing.deleteContract')}>
                  <Trash2 className="h-4 w-4" />
                </Button>
              )}
            </CardHeader>
            {c.contractType === 'FIXED_PRICE' && (
              <CardContent className="space-y-3">
                <Table>
                  <TableHeader><TableRow>
                    <TableHead>Milestone</TableHead><TableHead>{tl('billing.due')}</TableHead>
                    <TableHead className="text-right">{tl('billing.amount')}</TableHead><TableHead>{tl('common.status')}</TableHead><TableHead className="w-10" />{canManage && <TableHead className="w-10" />}
                  </TableRow></TableHeader>
                  <TableBody>
                    {c.milestones.map((m) => (
                      <TableRow key={m.id}>
                        <TableCell>{m.name}</TableCell><TableCell>{dmy(m.dueDate)}</TableCell>
                        <TableCell className="text-right font-mono">{money(m.amount, c.currency)}</TableCell>
                        <TableCell>
                          {canManage ? (
                            <select aria-label={tl('billing.status', { name: m.name })} className={selectCls} value={m.status}
                              onChange={(e) => guard(() => billingService.setMilestoneStatus(m.id, e.target.value))}>
                              {Object.entries(STATUS_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                            </select>
                          ) : STATUS_LABEL[m.status]}
                        </TableCell>
                        <TableCell>
                          <Button variant="ghost" size="icon" onClick={() => billingService.downloadInvoice(m.id).catch(() => undefined)} aria-label={tl('billing.downloadInvoicePdf', { name: m.name })}>
                            <Download className="h-4 w-4" />
                          </Button>
                        </TableCell>
                        {canManage && (
                          <TableCell><Button variant="ghost" size="icon" onClick={() => guard(() => billingService.deleteMilestone(m.id))} aria-label={tl('billing.deleteMilestone')}><Trash2 className="h-4 w-4" /></Button></TableCell>
                        )}
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
                {canManage && (
                  <form className="flex gap-2 items-end" onSubmit={(e) => {
                    e.preventDefault();
                    guard(async () => {
                      await billingService.addMilestone(c.id, { name: draft.name, amount: Number(draft.amount) });
                      setMs((s) => ({ ...s, [c.id]: { name: '', amount: '' } }));
                    });
                  }}>
                    <Input aria-label={tl('billing.milestoneName')} placeholder={tl('billing.milestoneName')} required value={draft.name}
                      onChange={(e) => setMs((s) => ({ ...s, [c.id]: { ...draft, name: e.target.value } }))} />
                    <Input aria-label={tl('billing.amount')} type="number" min={0} placeholder={tl('billing.amount')} required className="w-44" value={draft.amount}
                      onChange={(e) => setMs((s) => ({ ...s, [c.id]: { ...draft, amount: e.target.value } }))} />
                    <Button type="submit" variant="outline"><Plus className="h-4 w-4" /> Milestone</Button>
                  </form>
                )}
              </CardContent>
            )}
          </Card>
        );
      })}
      {contracts.length === 0 && <p className="text-center text-sm text-zinc-500 py-6">{tl('billing.noContractsYet')}</p>}
    </div>
  );
}

export default function BillingPage() {
  const { t: tl } = useI18n();
  const { hasPermission } = useAuth();
  const canManage = hasPermission('BILLING_MANAGE');

  if (!hasPermission('BILLING_VIEW')) return <AccessDenied what={tl('billing.clientsAndRevenue')} />;

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold">{tl('nav.billing')}</h1>
        <p className="text-sm text-zinc-500">{tl('billing.contractsPaymentMilestonesAnd')}</p>
      </div>
      <Tabs defaultValue="profit">
        <TabsList>
          <TabsTrigger value="profit">{tl('billing.profit')}</TabsTrigger>
          <TabsTrigger value="contracts">{tl('header.contracts')}</TabsTrigger>
          <TabsTrigger value="clients">{tl('billing.client')}</TabsTrigger>
          <TabsTrigger value="rates">{tl('billing.exchangeRates')}</TabsTrigger>
        </TabsList>
        <TabsContent value="profit" className="mt-4"><Profitability /></TabsContent>
        <TabsContent value="contracts" className="mt-4"><Contracts canManage={canManage} /></TabsContent>
        <TabsContent value="clients" className="mt-4"><Clients canManage={canManage} /></TabsContent>
        <TabsContent value="rates" className="mt-4"><Rates canManage={canManage} /></TabsContent>
      </Tabs>
    </div>
  );
}
