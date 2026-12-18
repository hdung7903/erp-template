'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { addDays, endOfMonth, format, startOfMonth, startOfWeek } from 'date-fns';
import { vi } from 'date-fns/locale';
import { ChevronLeft, ChevronRight, Clock, Coins, Loader2, Timer, Users } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { StatCard } from '@/components/shared/stat-card';
import { useAuth } from '@/hooks/use-auth';
import { projectService, type ProjectDto } from '@/services/project';
import { worklogService, type TimesheetDto } from '@/services/worklog';

const ISO = 'yyyy-MM-dd';
const hoursFmt = (h: number) => `${Number(h).toLocaleString('vi-VN', { maximumFractionDigits: 2 })}h`;
const vnd = (v?: number | null) =>
  v == null ? '—' : Number(v).toLocaleString('vi-VN', { style: 'currency', currency: 'VND', maximumFractionDigits: 0 });

/** Horizontal bars of hours per day; labels carry the values so color is never the only cue. */
function DailyHoursBars({ hoursByDate }: { hoursByDate: Record<string, number> }) {
  const days = Object.entries(hoursByDate);
  const max = Math.max(8, ...days.map(([, h]) => Number(h)));
  return (
    <div className="space-y-1.5" role="list" aria-label="Số giờ theo ngày">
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

function MyTimesheet() {
  const [weekStart, setWeekStart] = useState(() => startOfWeek(new Date(), { weekStartsOn: 1 }));
  const [data, setData] = useState<TimesheetDto | null>(null);
  const [loading, setLoading] = useState(true);

  const weekEnd = addDays(weekStart, 6);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setData(await worklogService.getMyTimesheet(format(weekStart, ISO), format(addDays(weekStart, 6), ISO)));
    } catch {
      setData(null);
    } finally {
      setLoading(false);
    }
  }, [weekStart]);

  useEffect(() => {
    void load();
  }, [load]);

  const workdayAvg = data ? Number(data.totalHours) / 5 : 0;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Button variant="outline" size="icon" onClick={() => setWeekStart((w) => addDays(w, -7))} aria-label="Tuần trước">
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <span className="text-sm font-semibold">
            {format(weekStart, 'dd/MM')} – {format(weekEnd, 'dd/MM/yyyy')}
          </span>
          <Button variant="outline" size="icon" onClick={() => setWeekStart((w) => addDays(w, 7))} aria-label="Tuần sau">
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
        <Button variant="ghost" size="sm" onClick={() => setWeekStart(startOfWeek(new Date(), { weekStartsOn: 1 }))}>
          Tuần này
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard title="Tổng giờ tuần" value={data ? hoursFmt(data.totalHours) : '–'} icon={<Clock className="h-4 w-4" />} />
        <StatCard title="Trung bình / ngày làm việc" value={data ? hoursFmt(workdayAvg) : '–'} icon={<Timer className="h-4 w-4" />} />
        <StatCard title="Số công việc" value={data ? new Set(data.entries.map((e) => e.issueId)).size : '–'} icon={<Users className="h-4 w-4" />} />
      </div>

      <Card className="dark:border-zinc-800 dark:bg-zinc-950/40">
        <CardHeader>
          <CardTitle className="text-sm">Giờ làm theo ngày</CardTitle>
          <CardDescription className="text-xs">Ghi nhận giờ trong màn hình chi tiết issue trên Kanban board.</CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? <Loader2 className="h-5 w-5 animate-spin text-zinc-400" /> : data && <DailyHoursBars hoursByDate={data.hoursByDate} />}
        </CardContent>
      </Card>

      <Card className="dark:border-zinc-800 dark:bg-zinc-950/40">
        <CardHeader>
          <CardTitle className="text-sm">Chi tiết</CardTitle>
        </CardHeader>
        <CardContent>
          {!data || data.entries.length === 0 ? (
            <p className="text-xs text-zinc-400">Chưa ghi nhận giờ làm nào trong tuần này.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Ngày</TableHead>
                  <TableHead>Công việc</TableHead>
                  <TableHead>Mô tả</TableHead>
                  <TableHead className="text-right">Giờ</TableHead>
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

  useEffect(() => {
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
          aria-label="Chọn dự án"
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
          <Button variant="outline" size="icon" onClick={() => setMonth((m) => startOfMonth(addDays(m, -1)))} aria-label="Tháng trước">
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <span className="text-sm font-semibold w-24 text-center">{format(month, 'MM/yyyy')}</span>
          <Button variant="outline" size="icon" onClick={() => setMonth((m) => startOfMonth(addDays(endOfMonth(m), 1)))} aria-label="Tháng sau">
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
        {loading && <Loader2 className="h-4 w-4 animate-spin text-zinc-400" />}
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard title="Tổng giờ dự án" value={data ? hoursFmt(data.totalHours) : '–'} icon={<Clock className="h-4 w-4" />} />
        <StatCard title="Chi phí nhân công (ước tính)" value={data ? vnd(data.totalCost) : '–'} icon={<Coins className="h-4 w-4" />} />
        <StatCard title="Thành viên đã log giờ" value={data ? data.members.length : '–'} icon={<Users className="h-4 w-4" />} />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="dark:border-zinc-800 dark:bg-zinc-950/40">
          <CardHeader>
            <CardTitle className="text-sm">Theo thành viên</CardTitle>
            <CardDescription className="text-xs">Chi phí = giờ × đơn giá theo cấp bậc (job level).</CardDescription>
          </CardHeader>
          <CardContent>
            {!data || data.members.length === 0 ? (
              <p className="text-xs text-zinc-400">Chưa có dữ liệu trong tháng này.</p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Thành viên</TableHead>
                    <TableHead className="text-right">Giờ</TableHead>
                    <TableHead className="text-right">Đơn giá</TableHead>
                    <TableHead className="text-right">Chi phí</TableHead>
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
            <CardTitle className="text-sm">Công việc tốn nhiều giờ nhất</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {topIssues.length === 0 ? (
              <p className="text-xs text-zinc-400">Chưa có dữ liệu.</p>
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
  const { hasPermission } = useAuth();
  const canViewProjects = hasPermission('TIMESHEET_VIEW_ALL');

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">Timesheet & Chi phí</h1>
        <p className="text-xs text-zinc-500 dark:text-zinc-400">
          Theo dõi giờ làm theo công việc, tổng hợp theo tuần và chi phí nhân công theo dự án.
        </p>
      </div>

      <Tabs defaultValue="me">
        <TabsList>
          <TabsTrigger value="me">Của tôi</TabsTrigger>
          {canViewProjects && <TabsTrigger value="project">Theo dự án</TabsTrigger>}
        </TabsList>
        <TabsContent value="me" className="mt-4">
          <MyTimesheet />
        </TabsContent>
        {canViewProjects && (
          <TabsContent value="project" className="mt-4">
            <ProjectTimesheet />
          </TabsContent>
        )}
      </Tabs>
    </div>
  );
}
