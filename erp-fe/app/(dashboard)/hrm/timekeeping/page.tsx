'use client';

import { getErrorMessage } from '@/lib/errors';
import { useAsyncEffect } from '@/hooks/use-async-effect';
import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { DataTable } from '@/components/shared/data-table';
import {
  Clock,
  CheckCircle,
  AlertCircle,
  Globe,
  TrendingUp,
  XCircle,
  CalendarCheck,
  Zap,
} from 'lucide-react';
import { toast } from 'sonner';
import { timekeepingService, TimekeepingDto } from '@/services/hrm';
import { useI18n } from '@/lib/i18n';

export default function TimekeepingPage() {
  const { t } = useI18n();

  // Interactive States
  const [isCheckedIn, setIsCheckedIn] = useState(false);
  const [isCheckedOut, setIsCheckedOut] = useState(false);
  const [checkInTime, setCheckInTime] = useState<string | null>(null);
  const [checkOutTime, setCheckOutTime] = useState<string | null>(null);

  // Timekeeping Logs
  const [logs, setLogs] = useState<TimekeepingDto[]>([]);
  const [, setLoading] = useState(true);

  const formatTimeStr = (isoStr?: string) => {
    if (!isoStr) return '--:--';
    try {
      const d = new Date(isoStr);
      return d.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
    } catch (_) {
      return isoStr;
    }
  };

  const fetchHistory = async () => {
    try {
      setLoading(true);
      const res = await timekeepingService.getMyHistory();
      setLogs(res || []);
      
      const today = new Date().toISOString().split('T')[0];
      const todayLog = (res || []).find(l => l.workDate === today);
      if (todayLog) {
        if (todayLog.checkIn) {
          setIsCheckedIn(true);
          setCheckInTime(formatTimeStr(todayLog.checkIn));
        }
        if (todayLog.checkOut) {
          setIsCheckedOut(true);
          setCheckOutTime(formatTimeStr(todayLog.checkOut));
        }
      }
    } catch (error) {
      toast.error(getErrorMessage(error) || t('attendance.couldNotLoadThe'));
    } finally {
      setLoading(false);
    }
  };

  useAsyncEffect(() => {
    fetchHistory();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- fetchHistory is recreated each render; deps below are the triggers
  }, []);

  const handleCheckIn = async () => {
    try {
      await timekeepingService.punchTime({ punchType: 'CHECK_IN' });
      toast.success(t('attendance.checkInSuccessful'));
      fetchHistory();
    } catch (error) {
      toast.error(getErrorMessage(error) || t('attendance.checkInError'));
    }
  };

  const handleCheckOut = async () => {
    try {
      await timekeepingService.punchTime({ punchType: 'CHECK_OUT' });
      toast.success(t('attendance.checkOutSuccessful'));
      fetchHistory();
    } catch (error) {
      toast.error(getErrorMessage(error) || t('attendance.checkOutError'));
    }
  };

  const getStatusBadge = (status: TimekeepingDto['status']) => {
    switch (status) {
      case 'NORMAL':
        return (
          <Badge className="bg-emerald-50 text-emerald-700 border border-emerald-200 shadow-none hover:bg-emerald-50 dark:bg-emerald-950/20 dark:text-emerald-400 dark:border-emerald-900/40 font-semibold flex items-center gap-1 w-fit py-0.5">
            <CheckCircle className="h-3 w-3 text-emerald-500" /> {t('attendance.onTime')}
          </Badge>
        );
      case 'LATE':
        return (
          <Badge className="bg-amber-50 text-amber-700 border border-amber-200 shadow-none hover:bg-amber-50 dark:bg-amber-950/20 dark:text-amber-400 dark:border-amber-900/40 font-semibold flex items-center gap-1 w-fit py-0.5">
            <AlertCircle className="h-3 w-3 text-amber-500" /> {t('attendance.late')}
          </Badge>
        );
      case 'ABSENT':
        return (
          <Badge className="bg-rose-50 text-rose-700 border border-rose-200 shadow-none hover:bg-rose-50 dark:bg-rose-950/20 dark:text-rose-400 dark:border-rose-900/40 font-semibold flex items-center gap-1 w-fit py-0.5">
            <XCircle className="h-3 w-3 text-rose-500" /> {t('common.absent')}
          </Badge>
        );
      default:
        return (
          <Badge className="bg-sky-50 text-sky-700 border border-sky-200 shadow-none hover:bg-sky-50 dark:bg-sky-950/20 dark:text-sky-400 dark:border-sky-900/40 font-semibold flex items-center gap-1 w-fit py-0.5">
            <CalendarCheck className="h-3 w-3 text-sky-500" /> {t('attendance.leftEarlyOther')}
          </Badge>
        );
    }
  };

  const columns = [
    {
      header: t('attendance.workingDay'),
      accessorKey: 'workDate',
      cell: (item: TimekeepingDto) => <span className="font-semibold text-zinc-900 dark:text-zinc-50">{item.workDate}</span>,
    },
    {
      header: t('attendance.checkInTime'),
      accessorKey: 'checkIn',
      cell: (item: TimekeepingDto) => (
        <span className="font-mono text-zinc-600 dark:text-zinc-400 font-semibold">
          {formatTimeStr(item.checkIn)}
        </span>
      ),
    },
    {
      header: t('attendance.checkOutTime'),
      accessorKey: 'checkOut',
      cell: (item: TimekeepingDto) => (
        <span className="font-mono text-zinc-600 dark:text-zinc-400 font-semibold">
          {formatTimeStr(item.checkOut)}
        </span>
      ),
    },
    {
      header: t('attendance.attendanceIp'),
      accessorKey: 'ipAddress',
      cell: (item: TimekeepingDto) => (
        <span className="text-[10px] text-zinc-400 font-mono truncate max-w-40 block">
          {item.ipAddress || '--'}
        </span>
      ),
    },
    {
      header: t('common.status'),
      accessorKey: 'status',
      cell: (item: TimekeepingDto) => getStatusBadge(item.status),
    },
  ];

  // Statistics counters
  const totalDays = logs.filter((l) => l.status === 'NORMAL' || l.status === 'LATE').length;
  const totalLate = logs.filter((l) => l.status === 'LATE').length;
  const totalLeave = logs.filter((l) => l.status === 'ABSENT').length;

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">{t('nav.timekeeping')}</h2>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            {t('attendance.checkInAndOut')}
          </p>
        </div>
      </div>

      {/* Main Interactive Check-in Punch Area */}
      <div className="grid gap-6 md:grid-cols-3">
        <Card className="col-span-1 md:col-span-2 dark:border-zinc-800 dark:bg-zinc-950/40 relative overflow-hidden flex flex-col justify-between">
          <CardHeader className="pb-4">
            <CardTitle className="text-sm font-bold text-zinc-900 dark:text-zinc-50 flex items-center gap-1.5">
              <Zap className="h-4.5 w-4.5 text-amber-500 fill-amber-500" />
              {t('attendance.officeIpBasedAttendance')}
            </CardTitle>
            <CardDescription className="text-xxs text-zinc-400">
              {t('attendance.attendanceIsRecordedOnly')}
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-6">
            <div className="flex flex-col sm:flex-row items-center gap-8 py-4 px-4 bg-zinc-50/50 dark:bg-zinc-900/10 border border-zinc-100 dark:border-zinc-900/50 rounded-2xl">
              <div className="flex flex-col items-center justify-center bg-white dark:bg-zinc-950 shadow-sm border border-zinc-100 dark:border-zinc-800 h-28 w-28 rounded-full">
                <Clock className="h-10 w-10 text-zinc-500 animate-pulse" />
                <span className="text-[10px] text-zinc-400 font-bold font-mono mt-1">{t('attendance.hanoiVn')}</span>
              </div>
              <div className="space-y-2 flex-1 text-center sm:text-left">
                <h4 className="text-sm font-bold text-zinc-900 dark:text-zinc-50">
                  {isCheckedIn ? t('attendance.checkIn', { checkInTime: checkInTime ?? '' }) : t('attendance.youHaveNotChecked')}
                </h4>
                <p className="text-[10px] text-zinc-400">
                  {isCheckedOut
                    ? t('attendance.youCheckedOutAt', { checkOutTime: checkOutTime ?? '' })
                    : isCheckedIn
                    ? t('attendance.rememberToCheckOut')
                    : t('attendance.pressTheCheckIn')}
                </p>
              </div>
            </div>

            <div className="flex gap-4">
              <Button
                onClick={handleCheckIn}
                disabled={isCheckedIn}
                className="flex-1 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-white dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200 font-bold py-6 px-4 gap-2 text-xs"
              >
                <CheckCircle className="h-4 w-4" /> {t('attendance.checkIn2')}
              </Button>
              <Button
                onClick={handleCheckOut}
                disabled={!isCheckedIn || isCheckedOut}
                variant="outline"
                className="flex-1 rounded-xl border-zinc-200 text-zinc-700 hover:bg-zinc-50 dark:border-zinc-800 dark:text-zinc-400 dark:hover:bg-zinc-900 font-bold py-6 px-4 gap-2 text-xs"
              >
                <Clock className="h-4 w-4" /> {t('attendance.checkOut')}
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Network & Shift Metadata */}
        <Card className="col-span-1 dark:border-zinc-800 dark:bg-zinc-950/40">
          <CardHeader>
            <CardTitle className="text-sm font-bold text-zinc-900 dark:text-zinc-50">{t('attendance.connectionInfo')}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-xxs">
            <div className="space-y-1.5">
              <span className="text-[10px] font-bold text-zinc-400 dark:text-zinc-500 uppercase flex items-center gap-1">
                <Globe className="h-3.5 w-3.5" /> {t('attendance.currentIpAddress')}
              </span>
              <span className="font-semibold font-mono text-zinc-700 dark:text-zinc-300">172.16.8.54</span>
            </div>
            <div className="space-y-1.5 border-t border-zinc-100 dark:border-zinc-900/60 pt-4">
              <span className="text-[10px] font-bold text-zinc-400 dark:text-zinc-500 uppercase flex items-center gap-1">
                <AlertCircle className="h-3.5 w-3.5" /> {t('attendance.assignedShift')}
              </span>
              <span className="font-semibold text-zinc-700 dark:text-zinc-300">{t('attendance.officeHoursShift08')}</span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Aggregate Counters */}
      <div className="grid gap-6 sm:grid-cols-3">
        <Card className="dark:border-zinc-800 dark:bg-zinc-950/40">
          <CardContent className="p-6 flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/20 dark:text-emerald-400">
              <TrendingUp className="h-6 w-6" />
            </div>
            <div>
              <p className="text-xxs font-medium text-zinc-500 dark:text-zinc-400">{t('attendance.actualWorkingDays')}</p>
              <h3 className="text-2xl font-bold text-zinc-900 dark:text-zinc-50">{t('attendance.workingDays', { n: totalDays })}</h3>
            </div>
          </CardContent>
        </Card>
        <Card className="dark:border-zinc-800 dark:bg-zinc-950/40">
          <CardContent className="p-6 flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-amber-50 text-amber-600 dark:bg-amber-950/20 dark:text-amber-400">
              <AlertCircle className="h-6 w-6" />
            </div>
            <div>
              <p className="text-xxs font-medium text-zinc-500 dark:text-zinc-400">{t('attendance.lateEarlyDepartures')}</p>
              <h3 className="text-2xl font-bold text-amber-600 dark:text-amber-400">{t('attendance.times', { n: totalLate })}</h3>
            </div>
          </CardContent>
        </Card>
        <Card className="dark:border-zinc-800 dark:bg-zinc-950/40">
          <CardContent className="p-6 flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-sky-50 text-sky-600 dark:bg-sky-950/20 dark:text-sky-400">
              <CalendarCheck className="h-6 w-6" />
            </div>
            <div>
              <p className="text-xxs font-medium text-zinc-500 dark:text-zinc-400">{t('attendance.approvedLeaveDays')}</p>
              <h3 className="text-2xl font-bold text-zinc-900 dark:text-zinc-50">{t('common.nDays', { n: totalLeave })}</h3>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Timesheet list logs table */}
      <Card className="dark:border-zinc-800 dark:bg-zinc-950/40">
        <CardHeader>
          <CardTitle className="text-base font-bold text-zinc-900 dark:text-zinc-50">{t('attendance.attendanceHistoryThisMonth')}</CardTitle>
          <CardDescription className="text-xxs text-zinc-400">{t('attendance.detailedLogOfYour')}</CardDescription>
        </CardHeader>
        <CardContent>
          <DataTable
            columns={columns}
            data={logs}
            searchKey="workDate"
            searchPlaceholder={t('attendance.filterByWorkingDay')}
            pageSize={5}
          />
        </CardContent>
      </Card>
    </div>
  );
}
