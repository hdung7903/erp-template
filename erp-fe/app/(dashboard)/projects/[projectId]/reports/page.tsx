'use client';

import React, { use, useEffect, useState } from 'react';
import Link from 'next/link';
import { format } from 'date-fns';
import { Loader2 } from 'lucide-react';
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { projectService, type ProjectDto } from '@/services/project';
import { reportService, type CumulativeFlowDto, type CycleStats, type CycleTimeDto } from '@/services/report';

// Done at the bottom of the stack so the growing "done" band reads as throughput.
const STACK_ORDER = ['DONE', 'IN_REVIEW', 'IN_PROGRESS', 'TODO', 'BACKLOG'];
const COLOR: Record<string, string> = {
  DONE: '#10b981',
  IN_REVIEW: '#8b5cf6',
  IN_PROGRESS: '#3b82f6',
  TODO: '#f59e0b',
  BACKLOG: '#a1a1aa',
};
const LABEL: Record<string, string> = {
  DONE: 'Hoàn thành',
  IN_REVIEW: 'Review',
  IN_PROGRESS: 'Đang làm',
  TODO: 'Cần làm',
  BACKLOG: 'Backlog',
};

const d = (v?: number | null) => (v == null ? '—' : `${v.toLocaleString('vi-VN')} ngày`);

function StatsCard({ title, description, stats }: { title: string; description: string; stats: CycleStats }) {
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardDescription>{description}</CardDescription>
        <CardTitle className="text-base">{title}</CardTitle>
      </CardHeader>
      <CardContent>
        <dl className="grid grid-cols-3 gap-2 text-center">
          {([['Trung bình', stats.average], ['Trung vị', stats.median], ['P85', stats.p85]] as const).map(([k, v]) => (
            <div key={k}>
              <dt className="text-xs text-zinc-500">{k}</dt>
              <dd className="text-lg font-semibold">{d(v)}</dd>
            </div>
          ))}
        </dl>
      </CardContent>
    </Card>
  );
}

export default function ReportsPage({ params }: { params: Promise<{ projectId: string }> }) {
  const { projectId: projectKey } = use(params);
  const [project, setProject] = useState<ProjectDto | null>(null);
  const [cfd, setCfd] = useState<CumulativeFlowDto | null>(null);
  const [cycle, setCycle] = useState<CycleTimeDto | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const proj = await projectService.getProjectDetailByKey(projectKey);
        const [c, t] = await Promise.all([reportService.getCfd(proj.id, 30), reportService.getCycleTime(proj.id, 90)]);
        if (!cancelled) {
          setProject(proj);
          setCfd(c);
          setCycle(t);
        }
      } catch {
        /* apiFetch toasts */
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [projectKey]);

  if (loading) return <div className="flex justify-center py-20"><Loader2 className="h-6 w-6 animate-spin" /></div>;

  const cfdData = (cfd?.points ?? []).map((p) => ({ date: format(new Date(`${p.date}T00:00:00`), 'dd/MM'), ...p.counts }));
  const stackKeys = STACK_ORDER.filter((s) => cfd?.statuses.includes(s));

  return (
    <div className="p-6 space-y-6 max-w-5xl">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold">Báo cáo luồng công việc · {project?.projectKey}</h1>
          <p className="text-sm text-zinc-500">Cumulative flow, cycle time và throughput tính từ lịch sử chuyển trạng thái.</p>
        </div>
        <div className="flex gap-2">
          <Link href={`/projects/${projectKey}/board`}><Button variant="outline" size="sm">Board</Button></Link>
          <Link href={`/projects/${projectKey}/releases`}><Button variant="outline" size="sm">Releases</Button></Link>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Cumulative Flow (30 ngày)</CardTitle>
          <CardDescription>
            Bề rộng mỗi dải là số issue ở trạng thái đó. Dải &ldquo;Đang làm&rdquo; phình ra nghĩa là WIP đang tăng (nút thắt).
          </CardDescription>
        </CardHeader>
        <CardContent className="h-80">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={cfdData}>
              <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.3} />
              <XAxis dataKey="date" tick={{ fontSize: 11 }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
              <Tooltip formatter={(v, name) => [v as number, LABEL[name as string] ?? name]} />
              <Legend formatter={(v) => LABEL[v as string] ?? v} />
              {stackKeys.map((s) => (
                <Area key={s} type="monotone" dataKey={s} stackId="1" stroke={COLOR[s]} fill={COLOR[s]} fillOpacity={0.75} />
              ))}
            </AreaChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {cycle && (
        <>
          <div className="grid gap-4 md:grid-cols-2">
            <StatsCard title="Cycle time" description="Từ lúc bắt đầu làm đến Done" stats={cycle.cycleTime} />
            <StatsCard title="Lead time" description="Từ lúc tạo issue đến Done" stats={cycle.leadTime} />
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Throughput theo tuần</CardTitle>
              <CardDescription>{cycle.completedCount} issue hoàn thành trong {cycle.days} ngày qua.</CardDescription>
            </CardHeader>
            <CardContent className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={cycle.throughput.map((t) => ({ week: format(new Date(`${t.weekStart}T00:00:00`), 'dd/MM'), completed: t.completed }))}>
                  <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.3} />
                  <XAxis dataKey="week" tick={{ fontSize: 11 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                  <Tooltip formatter={(v) => [v as number, 'Hoàn thành']} />
                  <Bar dataKey="completed" fill="#10b981" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle>Issue hoàn thành gần đây</CardTitle></CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Issue</TableHead><TableHead>Tiêu đề</TableHead>
                    <TableHead className="text-right">Chu kỳ (cycle)</TableHead><TableHead className="text-right">Lead time</TableHead>
                    <TableHead>Xong lúc</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {cycle.items.length === 0 && (
                    <TableRow><TableCell colSpan={5} className="text-center text-zinc-500">Chưa có issue nào hoàn thành.</TableCell></TableRow>
                  )}
                  {cycle.items.slice(0, 15).map((i) => (
                    <TableRow key={i.issueKey}>
                      <TableCell className="font-mono text-xs">{i.issueKey}</TableCell>
                      <TableCell>{i.title}</TableCell>
                      <TableCell className="text-right font-mono">{d(i.cycleDays)}</TableCell>
                      <TableCell className="text-right font-mono">{d(i.leadDays)}</TableCell>
                      <TableCell className="text-sm text-zinc-500">{format(new Date(i.doneAt), 'dd/MM/yyyy')}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
