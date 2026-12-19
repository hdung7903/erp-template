'use client';

import { useAsyncEffect } from '@/hooks/use-async-effect';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { addDays, endOfMonth, format, startOfMonth, startOfWeek } from 'date-fns';
import { vi } from 'date-fns/locale';
import { ChevronLeft, ChevronRight, Clock, Coins, Download, Loader2, Timer, Users } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { StatCard } from '@/components/shared/stat-card';
import { useAuth } from '@/hooks/use-auth';
import { projectService, type ProjectDto } from '@/services/project';
import { worklogService, timesheetApprovalService, type TimesheetDto, type TimesheetSubmissionDto } from '@/services/worklog';
import { toast } from 'sonner';
import { useI18n } from '@/lib/i18n';
import { lazyLabels } from '@/lib/i18n/runtime';

const ISO = 'yyyy-MM-dd';
const hoursFmt = (h: number) => `${Number(h).toLocaleString('vi-VN', { maximumFractionDigits: 2 })}h`;
const vnd = (v?: number | null) =>
  v == null ? '—' : Number(v).toLocaleString('vi-VN', { style: 'currency', currency: 'VND', maximumFractionDigits: 0 });

/** Horizontal bars of hours per day; labels carry the values so color is never the only cue. */
function DailyHoursBars({ hoursByDate }: { hoursByDate: Record<string, number> }) {
  const { t } = useI18n();
  const days = Object.entries(hoursByDate);
  const max = Math.max(8, ...days.map(([, h]) => Number(h)));
  return (
    <div className="space-y-1.5" role="list" aria-label={t('timesheet.hoursPerDay')}>
      {days.map(([date, h]) => {
        const d = new Date(`${date}T00:00:00`);
        const weekend = d.getDay() === 0 || d.getDay() === 6;
        return (
          <div key={date} role="listitem" className="flex items-center gap-3 text-xs">
            <span className={`w-24 shrink-0 ${weekend ? 'text-zinc-400' : 'text-zinc-600 dark:text-zinc-300'}`}>
              {format(d, 'EEE dd/MM', { locale: vi })}
            </span>
            <div className="flex-1 h-2.5 rounded-full bg-zinc-100 dark:bg-zinc-900 overflow-hidden">
              <div
                className={`h-full rounded-full ${Number(h) > 8 ? 'bg-amber-500' : 'bg-indigo-500'}`}
                style={{ width: `${(Number(h) / max) * 100}%` }}
              />
            </div>
            <span className="w-12 text-right font-mono font-semibold text-zinc-700 dark:text-zinc-200">
              {Number(h) > 0 ? hoursFmt(Number(h)) : '–'}
            </span>
          </div>
        );
      })}
    </div>
  );
}

const STATUS_LABEL: Record<string, string> = lazyLabels({
  NONE: 'label.timesheet.status.NONE',
  SUBMITTED: 'label.timesheet.status.SUBMITTED',
  APPROVED: 'label.timesheet.status.APPROVED',
  REJECTED: 'label.timesheet.status.REJECTED',
});
const STATUS_STYLE: Record<string, string> = {
  NONE: 'border-zinc-200 text-zinc-600 dark:border-zinc-800 dark:text-zinc-300',
  SUBMITTED: 'border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-200',
  APPROVED: 'border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-200',
  REJECTED: 'border-red-300 bg-red-50 text-red-800 dark:border-red-900 dark:bg-red-950/30 dark:text-red-200',
};

function SubmissionBar({
  submission,
  totalHours,
  futureWeek,
  submitting,
  onSubmit,
}: {
  submission: TimesheetSubmissionDto | null;
  totalHours: number;
  futureWeek: boolean;
  submitting: boolean;
  onSubmit: () => void;
}) {
  const { t } = useI18n();
  if (!submission) return null;
  const status = submission.status;
  const locked = status === 'SUBMITTED' || status === 'APPROVED';
  return (
    <div className={`flex flex-wrap items-center justify-between gap-3 rounded-lg border px-4 py-3 text-sm ${STATUS_STYLE[status]}`}>
      <div>
        <span className="font-semibold">{STATUS_LABEL[status]}</span>
        {status === 'REJECTED' && submission.reviewComment && (
          <span className="ml-2">— {submission.reviewedByName}: {submission.reviewComment}</span>
        )}
        {status === 'APPROVED' && submission.reviewedByName && <span className="ml-2">{t('timesheet.reviewedBy', { name: submission.reviewedByName })}</span>}
        {locked && <span className="ml-2 text-xs opacity-80">{t('timesheet.thisWeekSHours')}</span>}
      </div>
      {!locked && (
        <Button size="sm" disabled={submitting || futureWeek || totalHours === 0} onClick={onSubmit}>
          {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
          {status === 'REJECTED' ? t('timesheet.resubmit') : t('timesheet.submitWeeklyTimesheet')}
        </Button>
      )}
    </div>
  );
}

function Approvals() {
  const { t } = useI18n();
  const [items, setItems] = useState<TimesheetSubmissionDto[] | null>(null);
  const [rejecting, setRejecting] = useState<string | null>(null);
  const [comment, setComment] = useState('');

  const load = useCallback(() => {
    timesheetApprovalService.getPending().then(setItems).catch(() => setItems([]));
  }, []);
  useEffect(() => {
    load();
  }, [load]);

  const run = async (fn: () => Promise<unknown>, ok: string) => {
    try {
      await fn();
      toast.success(ok);
      setRejecting(null);
      setComment('');
      load();
    } catch {
      /* apiFetch toasts */
    }
  };

  if (!items) return <Loader2 className="h-5 w-5 animate-spin text-zinc-400" />;
  return (
    <Card className="dark:border-zinc-800 dark:bg-zinc-950/40">
      <CardHeader>
        <CardTitle className="text-sm">{t('timesheet.timesheetsPendingApproval')}</CardTitle>
        <CardDescription className="text-xs">{t('timesheet.employeesSubmitTimesheetsWeekly')}</CardDescription>
      </CardHeader>
      <CardContent>
        {items.length === 0 ? (
          <p className="text-xs text-zinc-400">{t('timesheet.noTimesheetsArePending')}</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t('role.HR_MANAGER')}</TableHead>
                <TableHead>{t('timesheet.week')}</TableHead>
                <TableHead className="text-right">{t('timesheet.totalHours')}</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.map((s) => (
                <React.Fragment key={s.id}>
                  <TableRow>
                    <TableCell className="text-xs font-medium">{s.userName}</TableCell>
                    <TableCell className="text-xs">
                      {format(new Date(`${s.weekStart}T00:00:00`), 'dd/MM')} – {format(addDays(new Date(`${s.weekStart}T00:00:00`), 6), 'dd/MM/yyyy')}
                    </TableCell>
                    <TableCell className="text-right font-mono text-xs font-semibold">{hoursFmt(s.totalHours)}</TableCell>
                    <TableCell className="text-right space-x-2">
                      <Button size="sm" onClick={() => run(() => timesheetApprovalService.approve(s.id!), t('status.approved'))}>{t('common.approve')}</Button>
                      <Button size="sm" variant="outline" onClick={() => setRejecting(rejecting === s.id ? null : s.id!)}>{t('status.rejected')}</Button>
                    </TableCell>
                  </TableRow>
                  {rejecting === s.id && (
                    <TableRow>
                      <TableCell colSpan={4}>
                        <form
                          className="flex gap-2"
                          onSubmit={(e) => {
                            e.preventDefault();
                            void run(() => timesheetApprovalService.reject(s.id!, comment), t('timesheet.rejected'));
                          }}
                        >
                          <input
                            aria-label={t('timesheet.rejectionReason')}
                            className="h-9 flex-1 rounded-md border bg-transparent px-3 text-sm"
                            placeholder={t('timesheet.rejectionReasonRequired')}
                            value={comment}
                            onChange={(e) => setComment(e.target.value)}
                            required
                          />
                          <Button type="submit" size="sm" variant="destructive">{t('timesheet.confirmRejection')}</Button>
                        </form>
                      </TableCell>
                    </TableRow>
                  )}
                </React.Fragment>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}

function MyTimesheet() {
  const { t } = useI18n();
  const [weekStart, setWeekStart] = useState(() => startOfWeek(new Date(), { weekStartsOn: 1 }));
  const [data, setData] = useState<TimesheetDto | null>(null);
  const [loading, setLoading] = useState(true);

  const [submission, setSubmission] = useState<TimesheetSubmissionDto | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const weekEnd = addDays(weekStart, 6);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const week = format(weekStart, ISO);
      const [sheet, sub] = await Promise.all([
        worklogService.getMyTimesheet(week, format(addDays(weekStart, 6), ISO)),
        timesheetApprovalService.getStatus(week).catch(() => null),
      ]);
      setData(sheet);
      setSubmission(sub);
    } catch {
      setData(null);
    } finally {
      setLoading(false);
    }
  }, [weekStart]);

  useAsyncEffect(() => {
    void load();
  }, [load]);

  const workdayAvg = data ? Number(data.totalHours) / 5 : 0;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Button variant="outline" size="icon" onClick={() => setWeekStart((w) => addDays(w, -7))} aria-label={t('common.previousWeek')}>
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <span className="text-sm font-semibold">
            {format(weekStart, 'dd/MM')} – {format(weekEnd, 'dd/MM/yyyy')}
          </span>
          <Button variant="outline" size="icon" onClick={() => setWeekStart((w) => addDays(w, 7))} aria-label={t('common.nextWeek')}>
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
        <div className="flex items-center gap-1">
          <Button
            variant="outline"
            size="sm"
            onClick={() => worklogService.exportMyTimesheet(format(weekStart, ISO), format(weekEnd, ISO)).catch(() => undefined)}
          >
            <Download className="h-4 w-4" /> {t('timesheet.exportExcel')}
          </Button>
          <Button variant="ghost" size="sm" onClick={() => setWeekStart(startOfWeek(new Date(), { weekStartsOn: 1 }))}>
            {t('timesheet.thisWeek')}
          </Button>
        </div>
      </div>

      <SubmissionBar
        submission={submission}
        totalHours={data ? Number(data.totalHours) : 0}
        futureWeek={weekStart > startOfWeek(new Date(), { weekStartsOn: 1 })}
        submitting={submitting}
        onSubmit={async () => {
          setSubmitting(true);
          try {
            setSubmission(await timesheetApprovalService.submit(format(weekStart, ISO)));
            toast.success(t('timesheet.timesheetSubmittedForApproval'));
          } catch {
            /* apiFetch toasts */
          } finally {
            setSubmitting(false);
          }
        }}
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard title={t('timesheet.totalHoursThisWeek')} value={data ? hoursFmt(data.totalHours) : '–'} icon={<Clock className="h-4 w-4" />} />
        <StatCard title={t('timesheet.averageWorkingDay')} value={data ? hoursFmt(workdayAvg) : '–'} icon={<Timer className="h-4 w-4" />} />
        <StatCard title={t('timesheet.numberOfTasks')} value={data ? new Set(data.entries.map((e) => e.issueId)).size : '–'} icon={<Users className="h-4 w-4" />} />
      </div>

      <Card className="dark:border-zinc-800 dark:bg-zinc-950/40">
        <CardHeader>
          <CardTitle className="text-sm">{t('timesheet.hoursByDay')}</CardTitle>
          <CardDescription className="text-xs">{t('timesheet.logHoursInThe')}</CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? <Loader2 className="h-5 w-5 animate-spin text-zinc-400" /> : data && <DailyHoursBars hoursByDate={data.hoursByDate} />}
        </CardContent>
      </Card>

      <Card className="dark:border-zinc-800 dark:bg-zinc-950/40">
        <CardHeader>
          <CardTitle className="text-sm">{t('timesheet.details')}</CardTitle>
        </CardHeader>
        <CardContent>
          {!data || data.entries.length === 0 ? (
            <p className="text-xs text-zinc-400">{t('timesheet.noHoursLoggedThis')}</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t('timesheet.date')}</TableHead>
                  <TableHead>{t('timesheet.task')}</TableHead>
                  <TableHead>{t('common.description')}</TableHead>
                  <TableHead className="text-right">{t('common.hours')}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.entries.map((e) => (
                  <TableRow key={e.id}>
                    <TableCell className="text-xs">{format(new Date(`${e.workDate}T00:00:00`), 'dd/MM')}</TableCell>
                    <TableCell className="text-xs">
                      <Link href={`/projects/${e.projectKey}/board`} className="font-mono font-semibold text-indigo-600 hover:underline">
                        {e.issueKey}
                      </Link>{' '}
                      <span className="text-zinc-500">{e.issueTitle}</span>
                    </TableCell>
                    <TableCell className="text-xs text-zinc-500">{e.description || '—'}</TableCell>
                    <TableCell className="text-right font-mono text-xs font-semibold">{hoursFmt(e.hours)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function ProjectTimesheet() {
  const { t } = useI18n();
  const [projects, setProjects] = useState<ProjectDto[]>([]);
  const [projectId, setProjectId] = useState<string>('');
  const [month, setMonth] = useState(() => startOfMonth(new Date()));
  const [data, setData] = useState<TimesheetDto | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    projectService
      .getProjects(0, 100)
      .then((page) => {
        setProjects(page.content);
        if (page.content.length > 0) setProjectId((current) => current || page.content[0].id);
      })
      .catch(() => setProjects([]));
  }, []);

  const load = useCallback(async () => {
    if (!projectId) return;
    setLoading(true);
    try {
      setData(await worklogService.getProjectTimesheet(projectId, format(month, ISO), format(endOfMonth(month), ISO)));
    } catch {
      setData(null);
    } finally {
      setLoading(false);
    }
  }, [projectId, month]);

  useAsyncEffect(() => {
    void load();
  }, [load]);

  const topIssues = useMemo(() => {
    if (!data) return [];
    const byIssue = new Map<string, { key: string; title: string; hours: number }>();
    data.entries.forEach((e) => {
      const cur = byIssue.get(e.issueId) ?? { key: e.issueKey, title: e.issueTitle, hours: 0 };
      cur.hours += Number(e.hours);
      byIssue.set(e.issueId, cur);
    });
    return [...byIssue.values()].sort((a, b) => b.hours - a.hours).slice(0, 8);
  }, [data]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <select
          aria-label={t('timesheet.selectProject')}
          value={projectId}
          onChange={(e) => setProjectId(e.target.value)}
          className="h-9 rounded-md border border-input bg-transparent px-3 text-sm dark:bg-zinc-950"
        >
          {projects.map((p) => (
            <option key={p.id} value={p.id}>
              {p.projectKey} — {p.name}
            </option>
          ))}
        </select>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="icon" onClick={() => setMonth((m) => startOfMonth(addDays(m, -1)))} aria-label={t('timesheet.previousMonth')}>
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <span className="text-sm font-semibold w-24 text-center">{format(month, 'MM/yyyy')}</span>
          <Button variant="outline" size="icon" onClick={() => setMonth((m) => startOfMonth(addDays(endOfMonth(m), 1)))} aria-label={t('timesheet.nextMonth')}>
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
        {loading && <Loader2 className="h-4 w-4 animate-spin text-zinc-400" />}
        <Button
          variant="outline"
          size="sm"
          disabled={!projectId}
          onClick={() => worklogService.exportProjectTimesheet(projectId, format(month, ISO), format(endOfMonth(month), ISO)).catch(() => undefined)}
        >
          <Download className="h-4 w-4" /> {t('timesheet.exportExcel')}
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard title={t('timesheet.totalProjectHours')} value={data ? hoursFmt(data.totalHours) : '–'} icon={<Clock className="h-4 w-4" />} />
        <StatCard title={t('timesheet.laborCostEstimated')} value={data ? vnd(data.totalCost) : '–'} icon={<Coins className="h-4 w-4" />} />
        <StatCard title={t('timesheet.membersWhoLoggedHours')} value={data ? data.members.length : '–'} icon={<Users className="h-4 w-4" />} />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="dark:border-zinc-800 dark:bg-zinc-950/40">
          <CardHeader>
            <CardTitle className="text-sm">{t('timesheet.byMember')}</CardTitle>
            <CardDescription className="text-xs">{t('timesheet.costHoursRateBy')}</CardDescription>
          </CardHeader>
          <CardContent>
            {!data || data.members.length === 0 ? (
              <p className="text-xs text-zinc-400">{t('timesheet.noDataThisMonth')}</p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t('role.member')}</TableHead>
                    <TableHead className="text-right">{t('common.hours')}</TableHead>
                    <TableHead className="text-right">{t('timesheet.rate')}</TableHead>
                    <TableHead className="text-right">{t('common.cost')}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.members.map((m) => (
                    <TableRow key={m.userId}>
                      <TableCell className="text-xs">
                        <span className="font-semibold">{m.userName}</span>
                        {m.levelName && <span className="block text-[10px] text-zinc-400">{m.levelName}</span>}
                      </TableCell>
                      <TableCell className="text-right font-mono text-xs">{hoursFmt(m.hours)}</TableCell>
                      <TableCell className="text-right font-mono text-xs">{vnd(m.hourlyRate)}</TableCell>
                      <TableCell className="text-right font-mono text-xs font-semibold">{vnd(m.cost)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        <Card className="dark:border-zinc-800 dark:bg-zinc-950/40">
          <CardHeader>
            <CardTitle className="text-sm">{t('timesheet.mostTimeConsumingTasks')}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {topIssues.length === 0 ? (
              <p className="text-xs text-zinc-400">{t('common.noDataYet')}</p>
            ) : (
              topIssues.map((i) => (
                <div key={i.key} className="flex items-center justify-between gap-3 text-xs">
                  <span className="truncate">
                    <span className="font-mono font-semibold text-indigo-600">{i.key}</span>{' '}
                    <span className="text-zinc-500">{i.title}</span>
                  </span>
                  <span className="font-mono font-semibold shrink-0">{hoursFmt(i.hours)}</span>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export default function TimesheetPage() {
  const { t } = useI18n();
  const { hasPermission } = useAuth();
  const canViewProjects = hasPermission('TIMESHEET_VIEW_ALL');
  const canApprove = hasPermission('TIMESHEET_APPROVE');

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">{t('nav.timesheet')}</h1>
        <p className="text-xs text-zinc-500 dark:text-zinc-400">
          {t('timesheet.trackHoursByTask')}
        </p>
      </div>

      <Tabs defaultValue="me">
        <TabsList>
          <TabsTrigger value="me">{t('timesheet.mine')}</TabsTrigger>
          {canViewProjects && <TabsTrigger value="project">{t('timesheet.byProject')}</TabsTrigger>}
          {canApprove && <TabsTrigger value="approvals">{t('status.pending')}</TabsTrigger>}
        </TabsList>
        <TabsContent value="me" className="mt-4">
          <MyTimesheet />
        </TabsContent>
        {canViewProjects && (
          <TabsContent value="project" className="mt-4">
            <ProjectTimesheet />
          </TabsContent>
        )}
        {canApprove && (
          <TabsContent value="approvals" className="mt-4">
            <Approvals />
          </TabsContent>
        )}
      </Tabs>
    </div>
  );
}
