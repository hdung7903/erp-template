'use client';

import React, { useState } from 'react';
import { useAuth } from '@/hooks/use-auth';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { DataTable } from '@/components/shared/data-table';
import {
  Clock,
  CheckCircle,
  AlertCircle,
  HelpCircle,
  MapPin,
  Globe,
  TrendingUp,
  XCircle,
  CalendarCheck,
  Zap,
} from 'lucide-react';
import { toast } from 'sonner';

interface TimeLogItem {
  date: string;
  checkIn: string | null;
  checkOut: string | null;
  status: 'NORMAL' | 'LATE' | 'ABSENT' | 'LEAVE';
  ipAddress: string | null;
  gps?: string | null;
}

export default function TimekeepingPage() {
  const { user } = useAuth();
  const todayStr = '2026-05-29'; // Local reference

  // Interactive States
  const [isCheckedIn, setIsCheckedIn] = useState(false);
  const [isCheckedOut, setIsCheckedOut] = useState(false);
  const [checkInTime, setCheckInTime] = useState<string | null>(null);
  const [checkOutTime, setCheckOutTime] = useState<string | null>(null);

  // Timekeeping Logs
  const [logs, setLogs] = useState<TimeLogItem[]>([
    {
      date: '2026-05-28',
      checkIn: '08:15 AM',
      checkOut: '05:35 PM',
      status: 'NORMAL',
      ipAddress: '192.168.1.12 (Văn phòng)',
      gps: '21.0278° N, 105.8342° E',
    },
    {
      date: '2026-05-27',
      checkIn: '08:45 AM', // Late! Standard start is 08:30 AM
      checkOut: '05:30 PM',
      status: 'LATE',
      ipAddress: '192.168.1.12 (Văn phòng)',
      gps: '21.0279° N, 105.8341° E',
    },
    {
      date: '2026-05-26',
      checkIn: null,
      checkOut: null,
      status: 'LEAVE', // Leave day!
      ipAddress: null,
      gps: null,
    },
    {
      date: '2026-05-25',
      checkIn: '08:20 AM',
      checkOut: '05:40 PM',
      status: 'NORMAL',
      ipAddress: '192.168.1.12 (Văn phòng)',
      gps: '21.0278° N, 105.8342° E',
    },
    {
      date: '2026-05-22',
      checkIn: null,
      checkOut: null,
      status: 'ABSENT', // Absent without excuse
      ipAddress: null,
      gps: null,
    },
    {
      date: '2026-05-21',
      checkIn: '08:25 AM',
      checkOut: '05:45 PM',
      status: 'NORMAL',
      ipAddress: '192.168.1.12 (Văn phòng)',
      gps: '21.0278° N, 105.8342° E',
    },
    {
      date: '2026-05-20',
      checkIn: '08:29 AM',
      checkOut: '05:31 PM',
      status: 'NORMAL',
      ipAddress: '192.168.1.12 (Văn phòng)',
      gps: '21.0278° N, 105.8342° E',
    },
    {
      date: '2026-05-19',
      checkIn: '08:50 AM',
      checkOut: '06:00 PM',
      status: 'LATE',
      ipAddress: '192.168.1.12 (Văn phòng)',
      gps: '21.0279° N, 105.8341° E',
    },
    {
      date: '2026-05-18',
      checkIn: '08:10 AM',
      checkOut: '05:35 PM',
      status: 'NORMAL',
      ipAddress: '192.168.1.12 (Văn phòng)',
      gps: '21.0278° N, 105.8342° E',
    },
    {
      date: '2026-05-15',
      checkIn: '08:15 AM',
      checkOut: '05:30 PM',
      status: 'NORMAL',
      ipAddress: '192.168.1.12 (Văn phòng)',
      gps: '21.0278° N, 105.8342° E',
    },
    {
      date: '2026-05-14',
      checkIn: '08:22 AM',
      checkOut: '05:32 PM',
      status: 'NORMAL',
      ipAddress: '192.168.1.12 (Văn phòng)',
      gps: '21.0278° N, 105.8342° E',
    },
    {
      date: '2026-05-13',
      checkIn: '08:41 AM',
      checkOut: '05:40 PM',
      status: 'LATE',
      ipAddress: '192.168.1.12 (Văn phòng)',
      gps: '21.0279° N, 105.8341° E',
    },
    {
      date: '2026-05-12',
      checkIn: '08:20 AM',
      checkOut: '05:30 PM',
      status: 'NORMAL',
      ipAddress: '192.168.1.12 (Văn phòng)',
      gps: '21.0278° N, 105.8342° E',
    },
    {
      date: '2026-05-11',
      checkIn: '08:18 AM',
      checkOut: '05:42 PM',
      status: 'NORMAL',
      ipAddress: '192.168.1.12 (Văn phòng)',
      gps: '21.0278° N, 105.8342° E',
    },
    {
      date: '2026-05-08',
      checkIn: '08:24 AM',
      checkOut: '05:35 PM',
      status: 'NORMAL',
      ipAddress: '192.168.1.12 (Văn phòng)',
      gps: '21.0278° N, 105.8342° E',
    },
    {
      date: '2026-05-07',
      checkIn: '08:12 AM',
      checkOut: '05:30 PM',
      status: 'NORMAL',
      ipAddress: '192.168.1.12 (Văn phòng)',
      gps: '21.0278° N, 105.8342° E',
    },
    {
      date: '2026-05-06',
      checkIn: '08:15 AM',
      checkOut: '05:30 PM',
      status: 'NORMAL',
      ipAddress: '192.168.1.12 (Văn phòng)',
      gps: '21.0278° N, 105.8342° E',
    },
    {
      date: '2026-05-05',
      checkIn: '08:22 AM',
      checkOut: '05:40 PM',
      status: 'NORMAL',
      ipAddress: '192.168.1.12 (Văn phòng)',
      gps: '21.0278° N, 105.8342° E',
    },
    {
      date: '2026-05-04',
      checkIn: '08:11 AM',
      checkOut: '05:31 PM',
      status: 'NORMAL',
      ipAddress: '192.168.1.12 (Văn phòng)',
      gps: '21.0278° N, 105.8342° E',
    },
  ]);

  const handleCheckIn = () => {
    const time = new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
    setCheckInTime(time);
    setIsCheckedIn(true);
    toast.success(`Chấm công vào làm (Check-in) thành công lúc ${time}.`);

    // Prepend dynamic item
    const newLog: TimeLogItem = {
      date: todayStr,
      checkIn: time,
      checkOut: null,
      status: 'NORMAL', // Will evaluate status
      ipAddress: '172.16.8.54 (IP Văn phòng)',
    };
    setLogs((prev) => [newLog, ...prev]);
  };

  const handleCheckOut = () => {
    const time = new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
    setCheckOutTime(time);
    setIsCheckedOut(true);
    toast.success(`Chấm công ra về (Check-out) thành công lúc ${time}.`);

    // Update log today
    setLogs((prev) =>
      prev.map((log) => {
        if (log.date === todayStr) {
          return { ...log, checkOut: time };
        }
        return log;
      })
    );
  };

  const getStatusBadge = (status: TimeLogItem['status']) => {
    switch (status) {
      case 'NORMAL':
        return (
          <Badge className="bg-emerald-50 text-emerald-700 border border-emerald-200 shadow-none hover:bg-emerald-50 dark:bg-emerald-950/20 dark:text-emerald-400 dark:border-emerald-900/40 font-semibold flex items-center gap-1 w-fit py-0.5">
            <CheckCircle className="h-3 w-3 text-emerald-500" /> Đúng giờ
          </Badge>
        );
      case 'LATE':
        return (
          <Badge className="bg-amber-50 text-amber-700 border border-amber-200 shadow-none hover:bg-amber-50 dark:bg-amber-950/20 dark:text-amber-400 dark:border-amber-900/40 font-semibold flex items-center gap-1 w-fit py-0.5">
            <AlertCircle className="h-3 w-3 text-amber-500" /> Đi muộn
          </Badge>
        );
      case 'ABSENT':
        return (
          <Badge className="bg-rose-50 text-rose-700 border border-rose-200 shadow-none hover:bg-rose-50 dark:bg-rose-950/20 dark:text-rose-400 dark:border-rose-900/40 font-semibold flex items-center gap-1 w-fit py-0.5">
            <XCircle className="h-3 w-3 text-rose-500" /> Vắng mặt
          </Badge>
        );
      case 'LEAVE':
        return (
          <Badge className="bg-sky-50 text-sky-700 border border-sky-200 shadow-none hover:bg-sky-50 dark:bg-sky-950/20 dark:text-sky-400 dark:border-sky-900/40 font-semibold flex items-center gap-1 w-fit py-0.5">
            <CalendarCheck className="h-3 w-3 text-sky-500" /> Nghỉ phép
          </Badge>
        );
    }
  };

  const columns = [
    {
      header: 'Ngày làm việc',
      accessorKey: 'date',
      cell: (item: TimeLogItem) => <span className="font-semibold text-zinc-900 dark:text-zinc-50">{item.date}</span>,
    },
    {
      header: 'Giờ vào (Check-In)',
      accessorKey: 'checkIn',
      cell: (item: TimeLogItem) => (
        <span className="font-mono text-zinc-600 dark:text-zinc-400 font-semibold">
          {item.checkIn || '--:--'}
        </span>
      ),
    },
    {
      header: 'Giờ ra (Check-Out)',
      accessorKey: 'checkOut',
      cell: (item: TimeLogItem) => (
        <span className="font-mono text-zinc-600 dark:text-zinc-400 font-semibold">
          {item.checkOut || '--:--'}
        </span>
      ),
    },
    {
      header: 'IP Chấm công',
      accessorKey: 'ipAddress',
      cell: (item: TimeLogItem) => (
        <span className="text-[10px] text-zinc-400 font-mono truncate max-w-40 block">
          {item.ipAddress || '--'}
        </span>
      ),
    },
    {
      header: 'Trạng thái',
      accessorKey: 'status',
      cell: (item: TimeLogItem) => getStatusBadge(item.status),
    },
  ];

  // Statistics counters
  const totalDays = logs.filter((l) => l.status === 'NORMAL' || l.status === 'LATE').length;
  const totalLate = logs.filter((l) => l.status === 'LATE').length;
  const totalLeave = logs.filter((l) => l.status === 'LEAVE').length;

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">Bảng chấm công</h2>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            Chấm công vào làm, ra về bằng định vị văn phòng, và theo dõi lịch sử giờ giấc làm việc thực tế hàng tháng.
          </p>
        </div>
      </div>

      {/* Main Interactive Check-in Punch Area */}
      <div className="grid gap-6 md:grid-cols-3">
        <Card className="col-span-1 md:col-span-2 dark:border-zinc-800 dark:bg-zinc-950/40 relative overflow-hidden flex flex-col justify-between">
          <CardHeader className="pb-4">
            <CardTitle className="text-sm font-bold text-zinc-900 dark:text-zinc-50 flex items-center gap-1.5">
              <Zap className="h-4.5 w-4.5 text-amber-500 fill-amber-500" />
              Chấm Công Nhận Diện IP Văn Phòng
            </CardTitle>
            <CardDescription className="text-xxs text-zinc-400">
              Chỉ cho phép ghi nhận công khi bạn kết nối mạng Wi-Fi/Ethernet nội bộ của công ty.
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-6">
            <div className="flex flex-col sm:flex-row items-center gap-8 py-4 px-4 bg-zinc-50/50 dark:bg-zinc-900/10 border border-zinc-100 dark:border-zinc-900/50 rounded-2xl">
              <div className="flex flex-col items-center justify-center bg-white dark:bg-zinc-950 shadow-sm border border-zinc-100 dark:border-zinc-800 h-28 w-28 rounded-full">
                <Clock className="h-10 w-10 text-zinc-500 animate-pulse" />
                <span className="text-[10px] text-zinc-400 font-bold font-mono mt-1">Hà Nội, VN</span>
              </div>
              <div className="space-y-2 flex-1 text-center sm:text-left">
                <div className="flex items-center justify-center sm:justify-start gap-1 text-xxs text-emerald-600 dark:text-emerald-400 font-bold bg-emerald-50 dark:bg-emerald-950/15 py-1 px-2.5 rounded-full w-fit">
                  <Globe className="h-3 w-3" /> Mạng Wi-Fi Hợp lệ: 192.168.1.12
                </div>
                <h4 className="text-sm font-bold text-zinc-900 dark:text-zinc-50">
                  {isCheckedIn ? `Giờ vào: ${checkInTime}` : 'Hôm nay bạn chưa Check-in'}
                </h4>
                <p className="text-[10px] text-zinc-400">
                  {isCheckedOut
                    ? `Bạn đã Check-out lúc ${checkOutTime}. Hẹn gặp lại vào ngày mai!`
                    : isCheckedIn
                    ? 'Hãy nhớ bấm Check-out vào cuối ngày làm việc của bạn.'
                    : 'Nhấn nút Check-in để bắt đầu một ngày làm việc đầy năng lượng.'}
                </p>
              </div>
            </div>

            <div className="flex gap-4">
              <Button
                onClick={handleCheckIn}
                disabled={isCheckedIn}
                className="flex-1 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-white dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200 font-bold py-6 px-4 gap-2 text-xs"
              >
                <CheckCircle className="h-4 w-4" /> Check-In Vào Làm
              </Button>
              <Button
                onClick={handleCheckOut}
                disabled={!isCheckedIn || isCheckedOut}
                variant="outline"
                className="flex-1 rounded-xl border-zinc-200 text-zinc-700 hover:bg-zinc-50 dark:border-zinc-800 dark:text-zinc-400 dark:hover:bg-zinc-900 font-bold py-6 px-4 gap-2 text-xs"
              >
                <Clock className="h-4 w-4" /> Check-Out Ra Về
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Network & Shift Metadata */}
        <Card className="col-span-1 dark:border-zinc-800 dark:bg-zinc-950/40">
          <CardHeader>
            <CardTitle className="text-sm font-bold text-zinc-900 dark:text-zinc-50">Thông tin Kết nối</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-xxs">
            <div className="space-y-1.5">
              <span className="text-[10px] font-bold text-zinc-400 dark:text-zinc-500 uppercase flex items-center gap-1">
                <Globe className="h-3.5 w-3.5" /> Địa chỉ IP hiện tại
              </span>
              <span className="font-semibold font-mono text-zinc-700 dark:text-zinc-300">172.16.8.54</span>
            </div>
            <div className="space-y-1.5 border-t border-zinc-100 dark:border-zinc-900/60 pt-4">
              <span className="text-[10px] font-bold text-zinc-400 dark:text-zinc-500 uppercase flex items-center gap-1">
                <AlertCircle className="h-3.5 w-3.5" /> Ca làm việc được gán
              </span>
              <span className="font-semibold text-zinc-700 dark:text-zinc-300">Ca hành chính sáng: 08:30 AM - 05:30 PM</span>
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
              <p className="text-xxs font-medium text-zinc-500 dark:text-zinc-400">Số ngày công thực tế</p>
              <h3 className="text-2xl font-bold text-zinc-900 dark:text-zinc-50">{totalDays} ngày công</h3>
            </div>
          </CardContent>
        </Card>
        <Card className="dark:border-zinc-800 dark:bg-zinc-950/40">
          <CardContent className="p-6 flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-amber-50 text-amber-600 dark:bg-amber-950/20 dark:text-amber-400">
              <AlertCircle className="h-6 w-6" />
            </div>
            <div>
              <p className="text-xxs font-medium text-zinc-500 dark:text-zinc-400">Số lần đi muộn/về sớm</p>
              <h3 className="text-2xl font-bold text-amber-600 dark:text-amber-400">{totalLate} lần</h3>
            </div>
          </CardContent>
        </Card>
        <Card className="dark:border-zinc-800 dark:bg-zinc-950/40">
          <CardContent className="p-6 flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-sky-50 text-sky-600 dark:bg-sky-950/20 dark:text-sky-400">
              <CalendarCheck className="h-6 w-6" />
            </div>
            <div>
              <p className="text-xxs font-medium text-zinc-500 dark:text-zinc-400">Số ngày nghỉ có phép</p>
              <h3 className="text-2xl font-bold text-zinc-900 dark:text-zinc-50">{totalLeave} ngày</h3>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Timesheet list logs table */}
      <Card className="dark:border-zinc-800 dark:bg-zinc-950/40">
        <CardHeader>
          <CardTitle className="text-base font-bold text-zinc-900 dark:text-zinc-50">Lịch sử Chấm công trong tháng</CardTitle>
          <CardDescription className="text-xxs text-zinc-400">Chi tiết nhật ký giờ vào, giờ ra và IP mạng chấm công của bạn.</CardDescription>
        </CardHeader>
        <CardContent>
          <DataTable
            columns={columns}
            data={logs}
            searchKey="date"
            searchPlaceholder="Lọc theo ngày làm việc..."
            pageSize={5}
          />
        </CardContent>
      </Card>
    </div>
  );
}
