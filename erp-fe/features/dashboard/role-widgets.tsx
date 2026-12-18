'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { AlertTriangle, CheckCircle2, ClipboardList, Receipt, Users } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { useAuth } from '@/hooks/use-auth';
import { reportService, type ManagerInsightsDto, type MyWorkDto } from '@/services/report';

const vnd = (v: number) => v.toLocaleString('vi-VN', { style: 'currency', currency: 'VND', maximumFractionDigits: 0 });
const STATUS_LABEL: Record<string, string> = { TODO: 'Cần làm', IN_PROGRESS: 'Đang làm', IN_REVIEW: 'Review' };

function MyWorkCard() {
  const [data, setData] = useState<MyWorkDto | null>(null);
  useEffect(() => {
    reportService.getMyWork().then(setData).catch(() => setData(null));
  }, []);
  if (!data) return null;
  const pct = Math.min(100, Math.round((Number(data.hoursThisWeek) / data.targetHours) * 100));

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base"><ClipboardList className="h-4 w-4" /> Việc của tôi</CardTitle>
        <CardDescription>
          {data.openIssues.length === 0 ? 'Không có việc đang mở.' : `${data.openIssues.length} việc đang mở`}
          {data.overdueCount > 0 && (
            <span className="ml-2 inline-flex items-center gap-1 text-red-600">
              <AlertTriangle className="h-3.5 w-3.5" /> {data.overdueCount} quá hạn
            </span>
          )}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div>
          <div className="flex justify-between text-xs text-zinc-500 mb-1">
            <span>Giờ làm tuần này</span>
            <span className="font-mono">{Number(data.hoursThisWeek).toLocaleString('vi-VN')}/{data.targetHours}h</span>
          </div>
          <Progress value={pct} />
        </div>
        <ul className="divide-y text-sm">
          {data.openIssues.map((i) => (
            <li key={i.id} className="flex items-center gap-2 py-1.5">
              <Link href={`/projects/${i.projectKey}/board`} className="font-mono text-xs text-indigo-600 hover:underline w-20 shrink-0">{i.issueKey}</Link>
              <span className="flex-1 truncate" title={i.title}>{i.title}</span>
              {i.overdue && <Badge variant="destructive" className="text-[10px]">Quá hạn</Badge>}
              <Badge variant="outline" className="text-[10px]">{STATUS_LABEL[i.status] ?? i.status}</Badge>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}

function ManagerCard() {
  const { hasPermission } = useAuth();
  const allowed = hasPermission('RESOURCE_VIEW') || hasPermission('BILLING_VIEW');
  const [data, setData] = useState<ManagerInsightsDto | null>(null);
  useEffect(() => {
    if (allowed) reportService.getManagerInsights().then(setData).catch(() => setData(null));
  }, [allowed]);
  if (!allowed || !data) return null;

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base">Sức khoẻ giao hàng</CardTitle>
        <CardDescription>Sprint đang chạy, quá tải nhân sự và công nợ.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          {data.overbookedPeople != null && (
            <Link href="/resources" className="rounded-lg border p-3 hover:bg-zinc-50 dark:hover:bg-zinc-900">
              <div className="flex items-center gap-1.5 text-xs text-zinc-500"><Users className="h-3.5 w-3.5" /> Quá tải tuần này</div>
              <div className={`text-2xl font-semibold ${data.overbookedPeople > 0 ? 'text-red-600' : 'text-emerald-600'}`}>{data.overbookedPeople}</div>
            </Link>
          )}
          {data.outstandingInvoices != null && (
            <Link href="/billing" className="rounded-lg border p-3 hover:bg-zinc-50 dark:hover:bg-zinc-900">
              <div className="flex items-center gap-1.5 text-xs text-zinc-500"><Receipt className="h-3.5 w-3.5" /> Chờ thu</div>
              <div className="text-lg font-semibold">{vnd(Number(data.outstandingInvoices))}</div>
            </Link>
          )}
        </div>
        <ul className="space-y-3">
          {data.activeSprints.map((s) => (
            <li key={`${s.projectKey}-${s.sprintName}`}>
              <div className="flex items-center justify-between text-sm">
                <Link href={`/projects/${s.projectKey}/reports`} className="font-medium hover:underline">{s.projectKey} · {s.sprintName}</Link>
                {s.atRisk ? (
                  <Badge variant="destructive" className="gap-1 text-[10px]"><AlertTriangle className="h-3 w-3" /> Chậm tiến độ</Badge>
                ) : (
                  <Badge variant="outline" className="gap-1 text-[10px]"><CheckCircle2 className="h-3 w-3 text-emerald-600" /> Đúng hướng</Badge>
                )}
              </div>
              <Progress value={s.percentDone} className="my-1.5" />
              <div className="text-xs text-zinc-500">{s.donePoints}/{s.totalPoints} điểm · còn {s.daysLeft} ngày</div>
            </li>
          ))}
          {data.activeSprints.length === 0 && <li className="text-sm text-zinc-500">Không có sprint nào đang chạy.</li>}
        </ul>
      </CardContent>
    </Card>
  );
}

export function RoleWidgets() {
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <MyWorkCard />
      <ManagerCard />
    </div>
  );
}
