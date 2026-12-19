'use client';

import { AccessDenied } from '@/components/shared/access-denied';
import React, { useCallback, useEffect, useState } from 'react';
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

const vnd = (v?: number | null) =>
  v == null ? '—' : Number(v).toLocaleString('vi-VN', { style: 'currency', currency: 'VND', maximumFractionDigits: 0 });
const money = (v: number | null | undefined, cur = 'VND') =>
  v == null ? '—' : cur === 'VND' ? vnd(v) : `${Number(v).toLocaleString('vi-VN')} ${cur}`;
const CURRENCIES = ['VND', 'USD', 'EUR', 'JPY', 'SGD'];
const dmy = (d?: string) => (d ? format(new Date(`${d}T00:00:00`), 'dd/MM/yyyy') : '—');
const selectCls = 'h-9 rounded-md border bg-transparent px-2 text-sm';
const TYPE_LABEL: Record<string, string> = { FIXED_PRICE: 'Trọn gói', TIME_MATERIALS: 'T&M' };
const STATUS_LABEL: Record<string, string> = { PLANNED: 'Dự kiến', INVOICED: 'Đã xuất hoá đơn', PAID: 'Đã thanh toán' };

function Profitability({ version }: { version: number }) {
  const [rows, setRows] = useState<ProfitabilityDto[] | null>(null);
  useEffect(() => {
    billingService.getProfitability().then(setRows).catch(() => setRows([]));
  }, [version]);

  if (!rows) return <div className="flex justify-center py-10"><Loader2 className="h-5 w-5 animate-spin" /></div>;
  const totals = summarizeProfitability(rows);
  return (
    <div className="space-y-4">
      {totals.excluded.length > 0 && (
        <div role="alert" className="flex items-start gap-2 rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <div>
            Thiếu tỷ giá — {totals.excluded.length} dự án chưa được tính vào tổng:
            <ul className="list-disc pl-5">
              {totals.excluded.map((r) => <li key={r.projectId}>{r.projectKey}: {r.rateWarning}</li>)}
            </ul>
          </div>
        </div>
      )}
      <div className="grid gap-4 md:grid-cols-3">
        <Card><CardHeader><CardDescription>Doanh thu ghi nhận</CardDescription><CardTitle>{vnd(totals.revenue)}</CardTitle></CardHeader></Card>
        <Card><CardHeader><CardDescription>Chi phí nhân công</CardDescription><CardTitle>{vnd(totals.cost)}</CardTitle></CardHeader></Card>
        <Card><CardHeader><CardDescription>Lợi nhuận gộp</CardDescription>
          <CardTitle className={totals.margin < 0 ? 'text-red-600' : 'text-emerald-600'}>{vnd(totals.margin)}</CardTitle></CardHeader></Card>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Lợi nhuận theo dự án</CardTitle>
          <CardDescription>
            Mọi số tiền quy đổi sang VND theo tỷ giá gần nhất trước hoặc đúng ngày hạn milestone (T&M: hôm nay). Trọn gói: doanh thu = milestone đã xuất hoá đơn/thanh toán. T&amp;M: doanh thu = số giờ × đơn giá.
            Chi phí = số giờ × đơn giá nội bộ theo cấp bậc.
          </CardDescription>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Dự án</TableHead><TableHead>Khách hàng</TableHead><TableHead>Loại</TableHead>
                <TableHead className="text-right">Giờ</TableHead><TableHead className="text-right">Doanh thu (VND)</TableHead>
                <TableHead className="text-right">Chi phí</TableHead><TableHead className="text-right">Lợi nhuận</TableHead>
                <TableHead className="text-right">Biên</TableHead><TableHead className="text-right">Chờ thu</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.length === 0 && (
                <TableRow><TableCell colSpan={9} className="text-center text-zinc-500">Chưa có hợp đồng nào.</TableCell></TableRow>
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
                    <TableCell className="text-right font-mono">{missing ? <span title={r.rateWarning ?? ''} className="text-amber-600">Thiếu tỷ giá</span> : vnd(r.revenue)}</TableCell>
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

function Rates({ canManage, onChanged }: { canManage: boolean; onChanged: () => void }) {
  const [rates, setRates] = useState<ExchangeRateDto[]>([]);
  const [form, setForm] = useState({ currency: 'USD', rateDate: format(new Date(), 'yyyy-MM-dd'), rate: '' });
  const load = useCallback(() => { billingService.getExchangeRates().then(setRates).catch(() => setRates([])); }, []);
  useEffect(() => { load(); }, [load]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await billingService.createExchangeRate({ currency: form.currency, rateDate: form.rateDate, rateToVnd: Number(form.rate) });
      setForm({ ...form, rate: '' });
      toast.success('Đã thêm tỷ giá');
      load();
      onChanged();
    } catch { /* apiFetch toasts */ }
  };
  const remove = async (id: string) => {
    try { await billingService.deleteExchangeRate(id); load(); onChanged(); } catch { /* toasted */ }
  };

  return (
    <div className="space-y-4">
      {canManage && (
        <Card>
          <CardHeader>
            <CardTitle>Thêm tỷ giá</CardTitle>
            <CardDescription>1 đơn vị ngoại tệ = bao nhiêu VND, áp dụng từ ngày hiệu lực.</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={submit} className="grid gap-3 md:grid-cols-4 items-end">
              <div className="grid gap-1.5"><Label htmlFor="r-cur">Tiền tệ</Label>
                <select id="r-cur" className={selectCls} value={form.currency} onChange={(e) => setForm({ ...form, currency: e.target.value })}>
                  {CURRENCIES.filter((c) => c !== 'VND').map((c) => <option key={c} value={c}>{c}</option>)}
                </select></div>
              <div className="grid gap-1.5"><Label htmlFor="r-date">Ngày hiệu lực</Label>
                <Input id="r-date" type="date" required value={form.rateDate} onChange={(e) => setForm({ ...form, rateDate: e.target.value })} /></div>
              <div className="grid gap-1.5"><Label htmlFor="r-rate">VND / 1 đơn vị</Label>
                <Input id="r-rate" type="number" min={0} step="any" required value={form.rate} onChange={(e) => setForm({ ...form, rate: e.target.value })} /></div>
              <Button type="submit"><Plus className="h-4 w-4" /> Thêm</Button>
            </form>
          </CardContent>
        </Card>
      )}
      <Card>
        <CardContent className="pt-6">
          <Table>
            <TableHeader><TableRow>
              <TableHead>Tiền tệ</TableHead><TableHead>Ngày hiệu lực</TableHead>
              <TableHead className="text-right">VND / 1 đơn vị</TableHead>{canManage && <TableHead className="w-10" />}
            </TableRow></TableHeader>
            <TableBody>
              {rates.length === 0 && (
                <TableRow><TableCell colSpan={4} className="text-center text-zinc-500">Chưa có tỷ giá nào.</TableCell></TableRow>
              )}
              {rates.map((r) => (
                <TableRow key={r.id}>
                  <TableCell className="font-medium">{r.currency}</TableCell>
                  <TableCell>{dmy(r.rateDate)}</TableCell>
                  <TableCell className="text-right font-mono">{Number(r.rateToVnd).toLocaleString('vi-VN')}</TableCell>
                  {canManage && (
                    <TableCell><Button variant="ghost" size="icon" onClick={() => remove(r.id)} aria-label="Xoá tỷ giá"><Trash2 className="h-4 w-4" /></Button></TableCell>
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

function Clients({ canManage, onChanged }: { canManage: boolean; onChanged: () => void }) {
  const [clients, setClients] = useState<ClientDto[]>([]);
  const [form, setForm] = useState({ name: '', contactPerson: '', email: '', phone: '', taxCode: '' });
  const load = useCallback(() => { billingService.getClients().then(setClients).catch(() => setClients([])); }, []);
  useEffect(() => { load(); }, [load]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await billingService.createClient({
        name: form.name,
        contactPerson: form.contactPerson || undefined,
        email: form.email || undefined,
        phone: form.phone || undefined,
        taxCode: form.taxCode || undefined,
      });
      setForm({ name: '', contactPerson: '', email: '', phone: '', taxCode: '' });
      toast.success('Đã thêm khách hàng');
      load();
      onChanged();
    } catch { /* apiFetch toasts */ }
  };
  const remove = async (id: string) => {
    try { await billingService.deleteClient(id); load(); onChanged(); } catch { /* toasted */ }
  };

  return (
    <div className="space-y-4">
      {canManage && (
        <Card>
          <CardHeader><CardTitle>Thêm khách hàng</CardTitle></CardHeader>
          <CardContent>
            <form onSubmit={submit} className="grid gap-3 md:grid-cols-6 items-end">
              {([['name', 'Tên công ty'], ['contactPerson', 'Người liên hệ'], ['email', 'Email'], ['phone', 'Điện thoại'], ['taxCode', 'Mã số thuế']] as const).map(([k, label]) => (
                <div key={k} className="grid gap-1.5">
                  <Label htmlFor={`c-${k}`}>{label}</Label>
                  <Input id={`c-${k}`} value={form[k]} required={k === 'name'}
                    onChange={(e) => setForm({ ...form, [k]: e.target.value })} />
                </div>
              ))}
              <Button type="submit"><Plus className="h-4 w-4" /> Thêm</Button>
            </form>
          </CardContent>
        </Card>
      )}
      <Card>
        <CardContent className="pt-6">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Khách hàng</TableHead><TableHead>Liên hệ</TableHead><TableHead>MST</TableHead>
                <TableHead className="text-right">Hợp đồng</TableHead>{canManage && <TableHead className="w-10" />}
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
                      <Button variant="ghost" size="icon" onClick={() => remove(c.id)} aria-label="Xoá khách hàng">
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

function Contracts({ canManage, onChanged }: { canManage: boolean; onChanged: () => void }) {
  const [contracts, setContracts] = useState<ContractDto[]>([]);
  const [clients, setClients] = useState<ClientDto[]>([]);
  const [projects, setProjects] = useState<ProjectDto[]>([]);
  const [form, setForm] = useState({ clientId: '', projectId: '', name: '', type: 'FIXED_PRICE', value: '', currency: 'VND' });
  const [ms, setMs] = useState<Record<string, { name: string; amount: string }>>({});

  const load = useCallback(() => { billingService.getContracts().then(setContracts).catch(() => setContracts([])); }, []);
  useEffect(() => {
    load();
    billingService.getClients().then(setClients).catch(() => {});
    projectService.getProjects(0, 100).then((p) => setProjects(p.content)).catch(() => {});
  }, [load]);

  const refresh = () => { load(); onChanged(); };
  const guard = async (fn: () => Promise<unknown>) => { try { await fn(); refresh(); } catch { /* toasted */ } };

  const create = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.clientId || !form.projectId) { toast.error('Chọn khách hàng và dự án'); return; }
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
          <CardHeader><CardTitle>Thêm hợp đồng</CardTitle></CardHeader>
          <CardContent>
            <form onSubmit={create} className="grid gap-3 md:grid-cols-7 items-end">
              <div className="grid gap-1.5"><Label htmlFor="k-client">Khách hàng</Label>
                <select id="k-client" className={selectCls} value={form.clientId} onChange={(e) => setForm({ ...form, clientId: e.target.value })}>
                  <option value="">—</option>{clients.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select></div>
              <div className="grid gap-1.5"><Label htmlFor="k-project">Dự án</Label>
                <select id="k-project" className={selectCls} value={form.projectId} onChange={(e) => setForm({ ...form, projectId: e.target.value })}>
                  <option value="">—</option>{projects.map((p) => <option key={p.id} value={p.id}>{p.projectKey}</option>)}
                </select></div>
              <div className="grid gap-1.5"><Label htmlFor="k-name">Tên hợp đồng</Label>
                <Input id="k-name" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
              <div className="grid gap-1.5"><Label htmlFor="k-type">Loại</Label>
                <select id="k-type" className={selectCls} value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
                  <option value="FIXED_PRICE">Trọn gói</option><option value="TIME_MATERIALS">T&amp;M</option>
                </select></div>
              <div className="grid gap-1.5"><Label htmlFor="k-value">{form.type === 'FIXED_PRICE' ? 'Giá trị' : 'Đơn giá/giờ'}</Label>
                <Input id="k-value" type="number" min={0} required value={form.value} onChange={(e) => setForm({ ...form, value: e.target.value })} /></div>
              <div className="grid gap-1.5"><Label htmlFor="k-cur">Tiền tệ</Label>
                <select id="k-cur" className={selectCls} value={form.currency} onChange={(e) => setForm({ ...form, currency: e.target.value })}>
                  {CURRENCIES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select></div>
              <Button type="submit"><Plus className="h-4 w-4" /> Thêm</Button>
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
                  {c.contractType === 'FIXED_PRICE' ? money(c.fixedValue, c.currency) : `${money(c.hourlyRate, c.currency)}/giờ`}
                </CardDescription>
              </div>
              {canManage && (
                <Button variant="ghost" size="icon" onClick={() => guard(() => billingService.deleteContract(c.id))} aria-label="Xoá hợp đồng">
                  <Trash2 className="h-4 w-4" />
                </Button>
              )}
            </CardHeader>
            {c.contractType === 'FIXED_PRICE' && (
              <CardContent className="space-y-3">
                <Table>
                  <TableHeader><TableRow>
                    <TableHead>Milestone</TableHead><TableHead>Hạn</TableHead>
                    <TableHead className="text-right">Số tiền</TableHead><TableHead>Trạng thái</TableHead><TableHead className="w-10" />{canManage && <TableHead className="w-10" />}
                  </TableRow></TableHeader>
                  <TableBody>
                    {c.milestones.map((m) => (
                      <TableRow key={m.id}>
                        <TableCell>{m.name}</TableCell><TableCell>{dmy(m.dueDate)}</TableCell>
                        <TableCell className="text-right font-mono">{money(m.amount, c.currency)}</TableCell>
                        <TableCell>
                          {canManage ? (
                            <select aria-label={`Trạng thái ${m.name}`} className={selectCls} value={m.status}
                              onChange={(e) => guard(() => billingService.setMilestoneStatus(m.id, e.target.value))}>
                              {Object.entries(STATUS_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                            </select>
                          ) : STATUS_LABEL[m.status]}
                        </TableCell>
                        <TableCell>
                          <Button variant="ghost" size="icon" onClick={() => billingService.downloadInvoice(m.id).catch(() => undefined)} aria-label={`Tải hóa đơn PDF ${m.name}`}>
                            <Download className="h-4 w-4" />
                          </Button>
                        </TableCell>
                        {canManage && (
                          <TableCell><Button variant="ghost" size="icon" onClick={() => guard(() => billingService.deleteMilestone(m.id))} aria-label="Xoá milestone"><Trash2 className="h-4 w-4" /></Button></TableCell>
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
                    <Input aria-label="Tên milestone" placeholder="Tên milestone" required value={draft.name}
                      onChange={(e) => setMs((s) => ({ ...s, [c.id]: { ...draft, name: e.target.value } }))} />
                    <Input aria-label="Số tiền" type="number" min={0} placeholder="Số tiền" required className="w-44" value={draft.amount}
                      onChange={(e) => setMs((s) => ({ ...s, [c.id]: { ...draft, amount: e.target.value } }))} />
                    <Button type="submit" variant="outline"><Plus className="h-4 w-4" /> Milestone</Button>
                  </form>
                )}
              </CardContent>
            )}
          </Card>
        );
      })}
      {contracts.length === 0 && <p className="text-center text-sm text-zinc-500 py-6">Chưa có hợp đồng nào.</p>}
    </div>
  );
}

export default function BillingPage() {
  const { hasPermission } = useAuth();
  const canManage = hasPermission('BILLING_MANAGE');
  const [version, setVersion] = useState(0);
  const bump = () => setVersion((v) => v + 1);

  if (!hasPermission('BILLING_VIEW')) return <AccessDenied what="khách hàng và doanh thu" />;

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Khách hàng & Doanh thu</h1>
        <p className="text-sm text-zinc-500">Hợp đồng, milestone thanh toán và lợi nhuận gộp theo dự án.</p>
      </div>
      <Tabs defaultValue="profit">
        <TabsList>
          <TabsTrigger value="profit">Lợi nhuận</TabsTrigger>
          <TabsTrigger value="contracts">Hợp đồng</TabsTrigger>
          <TabsTrigger value="clients">Khách hàng</TabsTrigger>
          <TabsTrigger value="rates">Tỷ giá</TabsTrigger>
        </TabsList>
        <TabsContent value="profit" className="mt-4"><Profitability version={version} /></TabsContent>
        <TabsContent value="contracts" className="mt-4"><Contracts canManage={canManage} onChanged={bump} /></TabsContent>
        <TabsContent value="clients" className="mt-4"><Clients canManage={canManage} onChanged={bump} /></TabsContent>
        <TabsContent value="rates" className="mt-4"><Rates canManage={canManage} onChanged={bump} /></TabsContent>
      </Tabs>
    </div>
  );
}
