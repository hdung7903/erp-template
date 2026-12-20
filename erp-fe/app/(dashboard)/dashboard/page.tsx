'use client';

import { useAsyncEffect } from '@/hooks/use-async-effect';
import React, { useState } from 'react';
import { useAuth } from '@/hooks/use-auth';
import { useI18n } from '@/lib/i18n';
import { StatCard } from '@/components/shared/stat-card';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import {
  Users,
  FolderKanban,
  CalendarDays,
  FileSpreadsheet,
  Clock,
  MapPin,
  ArrowRight,
  TrendingUp,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip as RechartsTooltip,
} from 'recharts';
import { Badge } from '@/components/ui/badge';
import Link from 'next/link';
import { apiFetch } from '@/lib/api-client';
import { RoleWidgets } from '@/features/dashboard/role-widgets';

interface VelocityMonth {
  month: string;
  storyPoints: number;
  taskCompleted: number;
}

interface DashboardSummary {
  activeEmployees: number;
  totalProjects: number;
  pendingLeaves: number;
  sprintCompletionRate: number;
  velocity: VelocityMonth[];
}

export default function DashboardPage() {
  const { user } = useAuth();
  const { t } = useI18n();
  const [checkedIn, setCheckedIn] = useState(false);
  const [checkInTime, setCheckInTime] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);
  const [summary, setSummary] = useState<DashboardSummary | null>(null);

  useAsyncEffect(() => {
    setMounted(true);
    apiFetch<DashboardSummary>('/api/v1/dashboard/summary', { showErrorToast: false })
      .then(setSummary)
      .catch((e) => console.error('Không thể tải số liệu dashboard', e));
  }, []);

  const chartData = summary?.velocity ?? [];

  const handleTimecheck = () => {
    if (!checkedIn) {
      setCheckedIn(true);
      setCheckInTime(new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
    } else {
      setCheckedIn(false);
    }
  };

  const getGreeting = () => {
    const hr = new Date().getHours();
    if (hr < 12) return t('dashboard.goodMorning');
    if (hr < 18) return t('dashboard.goodAfternoon');
    return t('dashboard.goodEvening');
  };

  return (
    <div className="space-y-8">
      {/* Welcome Banner */}
      <div className="rounded-2xl bg-zinc-900 p-5 md:p-8 text-white dark:bg-zinc-900 dark:border dark:border-zinc-800 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-2">
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight">
            {getGreeting()}, {user?.fullName}!
          </h1>
          <p className="text-sm text-zinc-400 max-w-xl">
            {t('dashboard.loggedInAs')}{' '}
            <span className="font-semibold text-white">{user?.role?.description}</span>.
          </p>
        </div>

        {/* Quick Timekeeping widget */}
        <Card className="w-full md:w-80 bg-zinc-950 border-zinc-800 shadow-xl overflow-hidden rounded-xl shrink-0">
          <CardContent className="p-5 flex flex-col items-center text-center space-y-4">
            <div className="flex items-center gap-2 text-zinc-400 text-xs font-semibold uppercase tracking-wider">
              <Clock className="h-4.5 w-4.5 text-amber-400" />
              {t('dashboard.dailyAttendance')}
            </div>
            
            <div className="space-y-1">
              <p className="text-2xl font-bold text-white font-mono">
                {checkedIn ? t('dashboard.working') : t('dashboard.notCheckedIn')}
              </p>
              <p className="text-xxs text-zinc-400 flex items-center justify-center gap-1">
                <MapPin className="h-3 w-3 text-red-500" />
                {t('dashboard.attendanceToday')}
              </p>
            </div>

            <Button
              onClick={handleTimecheck}
              className={`w-full py-5 rounded-xl font-bold transition-all text-xs tracking-wider uppercase ${
                checkedIn
                  ? 'bg-rose-500 hover:bg-rose-600 text-white'
                  : 'bg-white hover:bg-zinc-200 text-zinc-950'
              }`}
            >
              {checkedIn ? 'Check Out' : 'Check In'}
            </Button>

            {checkedIn && checkInTime && (
              <p className="text-xxs text-emerald-400 font-semibold font-mono animate-pulse">
                {t('dashboard.checkedInAt', { time: checkInTime })}
              </p>
            )}
          </CardContent>
        </Card>
      </div>

      <RoleWidgets />

      {/* Grid Stat Cards */}
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title={t('dashboard.activeEmployees')}
          value={summary ? String(summary.activeEmployees) : '—'}
          icon={<Users className="h-5 w-5 text-indigo-500" />}
          description={t('dashboard.activeEmployeesDesc')}
        />
        <StatCard
          title={t('dashboard.projects')}
          value={summary ? String(summary.totalProjects) : '—'}
          icon={<FolderKanban className="h-5 w-5 text-sky-500" />}
          description={t('dashboard.projectsDesc')}
        />
        <StatCard
          title={t('dashboard.leaveRequests')}
          value={summary ? String(summary.pendingLeaves) : '—'}
          icon={<CalendarDays className="h-5 w-5 text-amber-500" />}
          description={t('dashboard.leaveRequestsDesc')}
        />
        <StatCard
          title={t('dashboard.sprintRate')}
          value={summary ? `${summary.sprintCompletionRate}%` : '—'}
          icon={<FileSpreadsheet className="h-5 w-5 text-emerald-500" />}
          description={t('dashboard.sprintRateDesc')}
        />
      </div>

      {/* Interactive Charts and Activities */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Project Velocity Area Chart */}
        <Card className="lg:col-span-2 overflow-hidden dark:border-zinc-800 dark:bg-zinc-950/40">
          <CardHeader className="flex flex-row items-center justify-between pb-4">
            <div className="space-y-1">
              <CardTitle className="text-base font-bold text-zinc-900 dark:text-zinc-50 flex items-center gap-2">
                <TrendingUp className="h-4.5 w-4.5 text-emerald-500" />
                {t('dashboard.velocityTitle')}
              </CardTitle>
              <CardDescription className="text-xxs text-zinc-500 dark:text-zinc-400">
                {t('dashboard.velocityDesc')}
              </CardDescription>
            </div>
            <Badge variant="outline" className="text-xxs dark:border-zinc-800">
              {t('dashboard.sprint6Ended')}
            </Badge>
          </CardHeader>
          <CardContent className="px-2 pt-4 pb-2">
            <div className="h-64 w-full">
              {mounted && (
                <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0}>
                  <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                    <defs>
                      <linearGradient id="colorPv" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#10b981" stopOpacity={0.2}/>
                        <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <XAxis dataKey="month" stroke="#888888" fontSize={10} tickLine={false} axisLine={false} />
                    <YAxis stroke="#888888" fontSize={10} tickLine={false} axisLine={false} />
                    <RechartsTooltip 
                      contentStyle={{ 
                        background: 'rgba(9, 9, 11, 0.95)', 
                        borderColor: '#27272a',
                        borderRadius: '8px',
                        color: '#fafafa',
                        fontSize: '11px'
                      }} 
                    />
                    <Area 
                      type="monotone" 
                      dataKey="storyPoints" 
                      name={t('dashboard.velocitySeries')} 
                      stroke="#10b981" 
                      strokeWidth={2} 
                      fillOpacity={1} 
                      fill="url(#colorPv)" 
                    />
                  </AreaChart>
                </ResponsiveContainer>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Recent Activities list */}
        <Card className="dark:border-zinc-800 dark:bg-zinc-950/40">
          <CardHeader>
            <CardTitle className="text-base font-bold text-zinc-900 dark:text-zinc-50">{t('dashboard.recentTitle')}</CardTitle>
            <CardDescription className="text-xxs text-zinc-500 dark:text-zinc-400">{t('dashboard.recentDesc')}</CardDescription>
          </CardHeader>
          <CardContent className="p-6 pt-0">
            <div className="space-y-5">
              {[
                {
                  author: t('dashboard.leHoangNam'),
                  action: t('dashboard.activatedSprint6'),
                  project: t('dashboard.projectHdung7903Workspace'),
                  time: t('dashboard.30MinutesAgo'),
                },
                {
                  author: t('dashboard.phamVanMinh'),
                  action: t('dashboard.movedTaskErp102'),
                  project: 'Scrum Board ERP',
                  time: t('dashboard.1HourAgo'),
                },
                {
                  author: t('dashboard.tranThiBich'),
                  action: t('dashboard.approvedTheLeaveRequest'),
                  project: t('dashboard.hoangVanDung'),
                  time: t('dashboard.3HoursAgo'),
                },
              ].map((act, idx) => (
                <div key={idx} className="flex gap-3 text-xs leading-normal">
                  <div className="mt-1 flex h-2 w-2 shrink-0 rounded-full bg-amber-400" />
                  <div className="space-y-1">
                    <p className="text-zinc-700 dark:text-zinc-300">
                      <span className="font-semibold text-zinc-900 dark:text-zinc-100">{act.author}</span>{' '}
                      {act.action} <span className="font-medium text-amber-600 dark:text-amber-400">{act.project}</span>
                    </p>
                    <p className="text-xxs font-mono text-zinc-500 dark:text-zinc-400">{act.time}</p>
                  </div>
                </div>
              ))}
            </div>
            
            <Link href="/projects" className="mt-5 inline-flex items-center gap-1 text-xs font-semibold text-zinc-500 hover:text-zinc-700 dark:text-zinc-400 dark:hover:text-zinc-200">
              {t('dashboard.viewAllProjects')} <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
