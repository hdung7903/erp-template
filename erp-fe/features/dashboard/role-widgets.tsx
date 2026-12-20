'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { AlertTriangle, CheckCircle2, ClipboardList, Receipt, Users } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { useAuth } from '@/hooks/use-auth';
import { reportService, type ManagerInsightsDto, type MyWorkDto } from '@/services/report';
import { useI18n } from '@/lib/i18n';
import { lazyLabels } from '@/lib/i18n/runtime';

const vnd = (v: number) => v.toLocaleString('vi-VN', { style: 'currency', currency: 'VND', maximumFractionDigits: 0 });
const STATUS_LABEL: Record<string, string> = lazyLabels(
  { TODO: 'label.status.TODO', IN_PROGRESS: 'label.status.IN_PROGRESS', IN_REVIEW: 'label.report.review' },
);

function MyWorkCard() {
  const { t } = useI18n();
  const [data, setData] = useState<MyWorkDto | null>(null);
  useEffect(() => {
    reportService.getMyWork().then(setData).catch(() => setData(null));
  }, []);
  if (!data) return null;
  const pct = Math.min(100, Math.round((Number(data.hoursThisWeek) / data.targetHours) * 100));

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base"><ClipboardList className="h-4 w-4" /> {t('demo.dev.mine')}</CardTitle>
        <CardDescription>
          {data.openIssues.length === 0 ? t('dashboard.noOpenTasks') : t('dashboard.openTasks', { length: data.openIssues.length })}
          {data.overdueCount > 0 && (
            <span className="ml-2 inline-flex items-center gap-1 text-red-600">
              <AlertTriangle className="h-3.5 w-3.5" /> {t('dashboard.overdueCount', { n: data.overdueCount })}
            </span>
          )}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div>
          <div className="flex justify-between text-xs text-zinc-500 mb-1">
            <span>{t('dashboard.hoursThisWeek')}</span>
            <span className="font-mono">{Number(data.hoursThisWeek).toLocaleString('vi-VN')}/{data.targetHours}h</span>
          </div>
          <Progress value={pct} aria-label={t('dashboard.hoursThisWeek')} />
        </div>
        <ul className="divide-y text-sm">
          {data.openIssues.map((i) => (
            <li key={i.id} className="flex items-center gap-2 py-1.5">
              <Link href={`/projects/${i.projectKey}/board`} className="font-mono text-xs text-indigo-600 hover:underline w-20 shrink-0">{i.issueKey}</Link>
              <span className="flex-1 truncate" title={i.title}>{i.title}</span>
              {i.overdue && <Badge variant="destructive" className="text-[10px]">{t('dashboard.overdue')}</Badge>}
              <Badge variant="outline" className="text-[10px]">{STATUS_LABEL[i.status] ?? i.status}</Badge>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}

function ManagerCard() {
  const { t } = useI18n();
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
        <CardTitle className="text-base">{t('demo.pm.health')}</CardTitle>
        <CardDescription>{t('dashboard.runningSprintsStaffOverload')}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          {data.overbookedPeople != null && (
            <Link href="/resources" className="rounded-lg border p-3 hover:bg-zinc-50 dark:hover:bg-zinc-900">
              <div className="flex items-center gap-1.5 text-xs text-zinc-500"><Users className="h-3.5 w-3.5" /> {t('dashboard.overloadedThisWeek')}</div>
              <div className={`text-2xl font-semibold ${data.overbookedPeople > 0 ? 'text-red-600' : 'text-emerald-600'}`}>{data.overbookedPeople}</div>
            </Link>
          )}
          {data.outstandingInvoices != null && (
            <Link href="/billing" className="rounded-lg border p-3 hover:bg-zinc-50 dark:hover:bg-zinc-900">
              <div className="flex items-center gap-1.5 text-xs text-zinc-500"><Receipt className="h-3.5 w-3.5" /> {t('common.receivable')}</div>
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
                  <Badge variant="destructive" className="gap-1 text-[10px]"><AlertTriangle className="h-3 w-3" /> {t('dashboard.behindSchedule')}</Badge>
                ) : (
                  <Badge variant="outline" className="gap-1 text-[10px]"><CheckCircle2 className="h-3 w-3 text-emerald-600" /> {t('dashboard.onTrack')}</Badge>
                )}
              </div>
              <Progress value={s.percentDone} className="my-1.5" aria-label={`${s.projectKey} · ${s.sprintName}`} />
              <div className="text-xs text-zinc-500">{t('dashboard.sprintProgress', { done: s.donePoints, total: s.totalPoints, days: s.daysLeft })}</div>
            </li>
          ))}
          {data.activeSprints.length === 0 && <li className="text-sm text-zinc-500">{t('dashboard.noSprintIsRunning')}</li>}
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
