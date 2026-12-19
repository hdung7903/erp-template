'use client';

import { AccessDenied } from '@/components/shared/access-denied';
import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { addWeeks, format, startOfWeek } from 'date-fns';
import { AlertTriangle, ChevronLeft, ChevronRight, Loader2, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useAuth } from '@/hooks/use-auth';
import { PeopleSearch } from '@/features/resources/people-search';
import { projectService, type ProjectDto } from '@/services/project';
import {
  resourceService,
  type AllocationDto,
  type UtilizationCell,
} from '@/services/resource';
import { useI18n } from '@/lib/i18n';

const ISO = 'yyyy-MM-dd';
const WEEKS = 8;

/** Heat level from load ratio. Text always carries the value, so colour is never the only cue. */
function cellClass(cell: UtilizationCell) {
  if (cell.overbooked) return 'bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-200 font-semibold';
  if (cell.allocatedPercent === 0) return 'bg-zinc-50 text-zinc-400 dark:bg-zinc-900';
  const ratio = cell.allocatedPercent / Math.max(cell.capacityPercent, 1);
  if (ratio >= 0.8) return 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200';
  return 'bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-200';
}

function Heatmap({ from, onPrev, onNext }: { from: Date; onPrev: () => void; onNext: () => void }) {
  const { t } = useI18n();
  const { data = null, isFetching: loading } = useQuery({
    queryKey: ['hrm', 'resources', 'utilization', format(from, ISO), WEEKS],
    queryFn: () => resourceService.getUtilization(format(from, ISO), WEEKS),
  });

  const overbookedCount = data?.rows.filter((r) => r.cells.some((c) => c.overbooked)).length ?? 0;

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0">
        <div>
          <CardTitle>{t('resources.staffUtilization')}</CardTitle>
          <CardDescription>
            {t('resources.ofCapacityAllocatedPer')}
            {overbookedCount > 0 && (
              <span className="ml-2 inline-flex items-center gap-1 text-red-600">
                <AlertTriangle className="h-3.5 w-3.5" /> {t('resources.overloadedCount', { n: overbookedCount })}
              </span>
            )}
          </CardDescription>
        </div>
        <div className="flex items-center gap-1">
          <Button variant="outline" size="icon" onClick={onPrev} aria-label={t('common.previousWeek')}>
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Button variant="outline" size="icon" onClick={onNext} aria-label={t('common.nextWeek')}>
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </CardHeader>
      <CardContent className="overflow-x-auto">
        {loading ? (
          <div className="flex justify-center py-10"><Loader2 className="h-5 w-5 animate-spin" /></div>
        ) : !data || data.rows.length === 0 ? (
          <p className="py-8 text-center text-sm text-zinc-500">{t('common.noDataYet')}</p>
        ) : (
          <table className="w-full border-separate border-spacing-1 text-sm">
            <thead>
              <tr>
                <th className="text-left font-medium text-zinc-500 pr-3">{t('role.HR_MANAGER')}</th>
                {data.weeks.map((w) => (
                  <th key={w} className="font-medium text-zinc-500 text-xs min-w-16">
                    {format(new Date(`${w}T00:00:00`), 'dd/MM')}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.rows.map((row) => (
                <tr key={row.userId}>
                  <td className="pr-3 whitespace-nowrap">
                    <div className="font-medium">{row.userName}</div>
                    <div className="text-xs text-zinc-500">{[row.level, row.department].filter(Boolean).join(' · ')}</div>
                  </td>
                  {row.cells.map((c) => (
                    <td
                      key={c.weekStart}
                      className={`rounded text-center py-2 ${cellClass(c)}`}
                      title={
                        c.projects.length
                          ? t('resources.capacity', { n1: c.projects.join(', '), capacityPercent: c.capacityPercent })
                          : t('resources.freeCapacity', { capacityPercent: c.capacityPercent })
                      }
                    >
                      {c.allocatedPercent > 0 ? `${c.allocatedPercent}%` : '–'}
                      {c.overbooked && <span className="sr-only"> {t('resources.overloaded')}</span>}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </CardContent>
    </Card>
  );
}

function Allocations({ canManage }: { canManage: boolean }) {
  const { t } = useI18n();
  const queryClient = useQueryClient();
  // Allocations feed the heatmap, so both live under one key and are invalidated together.
  const invalidate = () => queryClient.invalidateQueries({ queryKey: ['hrm', 'resources'] });
  const { data: items = [] as AllocationDto[] } = useQuery({
    queryKey: ['hrm', 'resources', 'allocations'],
    queryFn: () => resourceService.getAllocations(),
  });
  const { data: projects = [] as ProjectDto[] } = useQuery({
    queryKey: ['hrm', 'resources', 'projects'],
    queryFn: async () => (await projectService.getProjects(0, 100)).content,
  });
  const { data: people = [] as { id: string; name: string }[] } = useQuery({
    queryKey: ['hrm', 'resources', 'people-today', format(new Date(), ISO)],
    queryFn: async () => {
      const d = await resourceService.getUtilization(format(new Date(), ISO), 1);
      return d.rows.map((r) => ({ id: r.userId, name: r.userName }));
    },
  });
  const [form, setForm] = useState({
    userId: '',
    projectId: '',
    percent: '50',
    startDate: format(new Date(), ISO),
    endDate: format(addWeeks(new Date(), 4), ISO),
    role: '',
  });
  const create = useMutation({
    mutationFn: () =>
      resourceService.createAllocation({
        userId: form.userId,
        projectId: form.projectId,
        percent: Number(form.percent),
        startDate: form.startDate,
        endDate: form.endDate,
        role: form.role || undefined,
      }),
    onSuccess: () => {
      toast.success(t('resources.allocationAdded'));
      return invalidate();
    },
    // apiFetch already toasts failures.
  });
  const saving = create.isPending;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.userId || !form.projectId) {
      toast.error(t('resources.selectAPersonAnd'));
      return;
    }
    create.mutate();
  };

  const del = useMutation({
    mutationFn: (id: string) => resourceService.deleteAllocation(id),
    onSuccess: invalidate,
  });
  const remove = (id: string) => del.mutate(id);

  const selectCls = 'h-9 rounded-md border bg-transparent px-2 text-sm';

  return (
    <div className="space-y-4">
      {canManage && (
        <Card>
          <CardHeader><CardTitle>{t('resources.addAllocation')}</CardTitle></CardHeader>
          <CardContent>
            <form onSubmit={submit} className="grid gap-3 md:grid-cols-6 items-end">
              <div className="grid gap-1.5 md:col-span-1">
                <Label htmlFor="alloc-user">{t('role.HR_MANAGER')}</Label>
                <select id="alloc-user" className={selectCls} value={form.userId}
                  onChange={(e) => setForm({ ...form, userId: e.target.value })}>
                  <option value="">—</option>
                  {people.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="alloc-project">{t('dashboard.projects')}</Label>
                <select id="alloc-project" className={selectCls} value={form.projectId}
                  onChange={(e) => setForm({ ...form, projectId: e.target.value })}>
                  <option value="">—</option>
                  {projects.map((p) => <option key={p.id} value={p.id}>{p.projectKey} · {p.name}</option>)}
                </select>
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="alloc-pct">{t('resources.capacity2')}</Label>
                <Input id="alloc-pct" type="number" min={1} max={100} value={form.percent}
                  onChange={(e) => setForm({ ...form, percent: e.target.value })} />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="alloc-start">{t('common.fromDate')}</Label>
                <Input id="alloc-start" type="date" value={form.startDate}
                  onChange={(e) => setForm({ ...form, startDate: e.target.value })} />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="alloc-end">{t('common.toDate')}</Label>
                <Input id="alloc-end" type="date" value={form.endDate}
                  onChange={(e) => setForm({ ...form, endDate: e.target.value })} />
              </div>
              <Button type="submit" disabled={saving}>
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />} {t('common.add')}
              </Button>
            </form>
          </CardContent>
        </Card>
      )}
      <Card>
        <CardContent className="pt-6">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t('role.HR_MANAGER')}</TableHead>
                <TableHead>{t('dashboard.projects')}</TableHead>
                <TableHead>{t('common.role')}</TableHead>
                <TableHead className="text-right">%</TableHead>
                <TableHead>{t('common.time')}</TableHead>
                {canManage && <TableHead className="w-10" />}
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.length === 0 && (
                <TableRow><TableCell colSpan={6} className="text-center text-zinc-500">{t('resources.noAllocationsYet')}</TableCell></TableRow>
              )}
              {items.map((a) => (
                <TableRow key={a.id}>
                  <TableCell className="font-medium">{a.userName}</TableCell>
                  <TableCell>{a.projectKey}</TableCell>
                  <TableCell>{a.role ?? '—'}</TableCell>
                  <TableCell className="text-right font-mono">{a.percent}%</TableCell>
                  <TableCell className="text-sm text-zinc-500">
                    {format(new Date(`${a.startDate}T00:00:00`), 'dd/MM/yyyy')} – {format(new Date(`${a.endDate}T00:00:00`), 'dd/MM/yyyy')}
                  </TableCell>
                  {canManage && (
                    <TableCell>
                      <Button variant="ghost" size="icon" onClick={() => remove(a.id)} aria-label={t('resources.deleteAllocation')}>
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

export default function ResourcesPage() {
  const { t } = useI18n();
  const { hasPermission } = useAuth();
  const canManage = hasPermission('RESOURCE_MANAGE');
  const [from, setFrom] = useState(() => startOfWeek(new Date(), { weekStartsOn: 1 }));

  if (!hasPermission('RESOURCE_VIEW')) return <AccessDenied what={t('resources.resourcePlanning')} />;

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold">{t('nav.resources')}</h1>
        <p className="text-sm text-zinc-500">{t('resources.allocateStaffToProjects')}</p>
      </div>
      <Tabs defaultValue="heatmap">
        <TabsList>
          <TabsTrigger value="heatmap">{t('resources.weeklyHeatmap')}</TabsTrigger>
          <TabsTrigger value="allocations">{t('resources.allocation')}</TabsTrigger>
          <TabsTrigger value="people">{t('resources.searchBySkill')}</TabsTrigger>
        </TabsList>
        <TabsContent value="heatmap" className="mt-4">
          <Heatmap
            from={from}
            onPrev={() => setFrom((d) => addWeeks(d, -4))}
            onNext={() => setFrom((d) => addWeeks(d, 4))}
          />
        </TabsContent>
        <TabsContent value="allocations" className="mt-4">
          <Allocations canManage={canManage} />
        </TabsContent>
        <TabsContent value="people" className="mt-4">
          <PeopleSearch />
        </TabsContent>
      </Tabs>
    </div>
  );
}
