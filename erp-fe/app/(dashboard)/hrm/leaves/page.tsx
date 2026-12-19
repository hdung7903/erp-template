'use client';

import { getErrorMessage } from '@/lib/errors';
import { useAsyncEffect } from '@/hooks/use-async-effect';
import React, { useState } from 'react';
import { useAuth } from '@/hooks/use-auth';
import { DataTable } from '@/components/shared/data-table';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { CalendarDays, AlertCircle, CheckCircle2, XCircle, Plus, Send } from 'lucide-react';
import { toast } from 'sonner';
import { leaveService, LeaveRequestDto } from '@/services/hrm';
import { useI18n } from '@/lib/i18n';

export default function LeavesPage() {
  const { t } = useI18n();
  const { hasPermission } = useAuth();
  
  // State for balances
  const [balance, setBalance] = useState({
    totalAllowed: 12,
    used: 0,
    remaining: 12,
  });

  // State for requests
  const [requests, setRequests] = useState<LeaveRequestDto[]>([]);
  const [, setLoading] = useState(true);

  // Form State
  const [open, setOpen] = useState(false);
  const [leaveType, setLeaveType] = useState<'ANNUAL' | 'SICK' | 'UNPAID' | 'MATERNITY'>('ANNUAL');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [totalDays, setTotalDays] = useState('0');
  const [reason, setReason] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fetchBalance = async () => {
    try {
      const res = await leaveService.getMyBalance();
      if (res) {
        setBalance({
          totalAllowed: res.totalAllowed,
          used: res.used,
          remaining: res.remaining,
        });
      }
    } catch (error) {
      console.error('Không thể tải quỹ phép', error);
    }
  };

  const fetchRequests = async () => {
    try {
      setLoading(true);
      const res = await leaveService.getLeaveRequests();
      setRequests(res || []);
    } catch (error) {
      toast.error(getErrorMessage(error) || t('leave.couldNotLoadThe'));
    } finally {
      setLoading(false);
    }
  };

  useAsyncEffect(() => {
    fetchBalance();
    fetchRequests();
  }, []);

  // Automated leave days calculator based on system working hours configuration
  useAsyncEffect(() => {
    if (!startDate || !endDate) {
      setTotalDays('0');
      return;
    }
    const start = new Date(startDate);
    const end = new Date(endDate);
    if (isNaN(start.getTime()) || isNaN(end.getTime()) || start >= end) {
      setTotalDays('0');
      return;
    }

    // Load config from localStorage
    let config = {
      startHour: '08:00',
      endHour: '17:00',
      lunchStart: '12:00',
      lunchEnd: '13:00',
      workdays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
    };
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem('erp_system_working_config');
      if (stored) {
        try {
          config = JSON.parse(stored);
        } catch (e) {
          console.error(e);
        }
      }
    }

    const dayIdMap = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

    const parseTimeToMin = (timeStr: string) => {
      const [h, m] = timeStr.split(':').map(Number);
      return h * 60 + m;
    };

    const workStartMin = parseTimeToMin(config.startHour);
    const workEndMin = parseTimeToMin(config.endHour);
    const lunchStartMin = parseTimeToMin(config.lunchStart);
    const lunchEndMin = parseTimeToMin(config.lunchEnd);
    const standardWorkMinutesPerDay = 8 * 60; // 8 hours = 480 mins

    let totalWorkingMinutes = 0;
    const currentDate = new Date(start);
    const endSecs = end.getTime();

    while (currentDate.getTime() < endSecs) {
      const dayId = dayIdMap[currentDate.getDay()];
      const isWorkday = config.workdays.includes(dayId);

      if (isWorkday) {
        const dayStart = new Date(currentDate);
        dayStart.setHours(0, 0, 0, 0);
        
        const dayEnd = new Date(currentDate);
        dayEnd.setHours(24, 0, 0, 0);

        const boundStart = new Date(Math.max(start.getTime(), dayStart.getTime()));
        const boundEnd = new Date(Math.min(end.getTime(), dayEnd.getTime()));

        const startMin = boundStart.getHours() * 60 + boundStart.getMinutes();
        const endMin = boundEnd.getHours() * 60 + boundEnd.getMinutes();

        const clampStart = Math.max(workStartMin, startMin);
        const clampEnd = Math.min(workEndMin, endMin);

        if (clampStart < clampEnd) {
          let workMins = clampEnd - clampStart;
          
          const overlapLunchStart = Math.max(lunchStartMin, clampStart);
          const overlapLunchEnd = Math.min(lunchEndMin, clampEnd);
          if (overlapLunchStart < overlapLunchEnd) {
            workMins -= (overlapLunchEnd - overlapLunchStart);
          }
          
          totalWorkingMinutes += Math.max(0, workMins);
        }
      }

      currentDate.setDate(currentDate.getDate() + 1);
      currentDate.setHours(0, 0, 0, 0);
    }

    const totalDaysVal = totalWorkingMinutes / standardWorkMinutesPerDay;
    setTotalDays(totalDaysVal.toFixed(2));
  }, [startDate, endDate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!startDate || !endDate || !reason) {
      toast.error(t('leave.pleaseFillInAll'));
      return;
    }

    const numDays = parseFloat(totalDays);
    if (isNaN(numDays) || numDays <= 0) {
      toast.error(t('leave.theNumberOfLeave'));
      return;
    }

    try {
      setIsSubmitting(true);
      const startIso = new Date(startDate).toISOString();
      const endIso = new Date(endDate).toISOString();

      await leaveService.submitLeaveRequest({
        leaveType,
        startDate: startIso,
        endDate: endIso,
        totalDays: numDays,
        reason,
      });

      toast.success(t('leave.leaveRequestSubmittedSuccessfully'));
      setOpen(false);
      
      // Reset Form
      setStartDate('');
      setEndDate('');
      setTotalDays('0');
      setReason('');

      fetchRequests();
      fetchBalance();
    } catch (error) {
      toast.error(getErrorMessage(error) || t('leave.errorSubmittingTheLeave'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleApprove = async (id: string) => {
    try {
      await leaveService.approveRequest(id, 'APPROVE');
      toast.success(t('leave.leaveRequestApprovedSuccessfully', { id }));
      fetchRequests();
      fetchBalance();
    } catch (error) {
      toast.error(getErrorMessage(error) || t('leave.errorApprovingTheLeave'));
    }
  };

  const handleReject = async (id: string) => {
    try {
      await leaveService.approveRequest(id, 'REJECT');
      toast.error(t('leave.leaveRequestRejected', { id }));
      fetchRequests();
      fetchBalance();
    } catch (error) {
      toast.error(getErrorMessage(error) || t('leave.errorRejectingTheLeave'));
    }
  };

  const getLeaveTypeBadge = (type: LeaveRequestDto['leaveType']) => {
    switch (type) {
      case 'ANNUAL':
        return <Badge className="bg-sky-50 text-sky-700 hover:bg-sky-50 dark:bg-sky-950/20 dark:text-sky-400 border-none shadow-none font-semibold">{t('leave.annualLeave')}</Badge>;
      case 'SICK':
        return <Badge className="bg-amber-50 text-amber-700 hover:bg-amber-50 dark:bg-amber-950/20 dark:text-amber-400 border-none shadow-none font-semibold">{t('leave.sickLeave')}</Badge>;
      case 'UNPAID':
        return <Badge className="bg-zinc-100 text-zinc-700 hover:bg-zinc-100 dark:bg-zinc-900 dark:text-zinc-400 border-none shadow-none font-semibold">{t('leave.unpaidLeave')}</Badge>;
      case 'MATERNITY':
        return <Badge className="bg-purple-50 text-purple-700 hover:bg-purple-50 dark:bg-purple-950/20 dark:text-purple-400 border-none shadow-none font-semibold">{t('leave.maternityLeave')}</Badge>;
    }
  };

  const getStatusBadge = (status: LeaveRequestDto['status']) => {
    switch (status) {
      case 'PENDING':
        return (
          <Badge className="bg-zinc-100 text-zinc-700 border border-zinc-200 shadow-none hover:bg-zinc-100 dark:bg-zinc-950 dark:text-zinc-400 dark:border-zinc-800 font-semibold flex items-center gap-1 w-fit py-0.5">
            <AlertCircle className="h-3 w-3 text-zinc-500" /> {t('status.pending')}
          </Badge>
        );
      case 'APPROVED_BY_PM':
        return (
          <Badge className="bg-amber-50 text-amber-700 border border-amber-200 shadow-none hover:bg-amber-50 dark:bg-amber-950/20 dark:text-amber-400 dark:border-amber-900/40 font-semibold flex items-center gap-1 w-fit py-0.5">
            <AlertCircle className="h-3 w-3 text-amber-500" /> {t('leave.pmPreApproved')}
          </Badge>
        );
      case 'APPROVED':
        return (
          <Badge className="bg-emerald-50 text-emerald-700 border border-emerald-200 shadow-none hover:bg-emerald-50 dark:bg-emerald-950/20 dark:text-emerald-400 dark:border-emerald-900/40 font-semibold flex items-center gap-1 w-fit py-0.5">
            <CheckCircle2 className="h-3 w-3 text-emerald-500" /> {t('leave.approved')}
          </Badge>
        );
      case 'REJECTED':
        return (
          <Badge className="bg-rose-50 text-rose-700 border border-rose-200 shadow-none hover:bg-rose-50 dark:bg-rose-950/20 dark:text-rose-400 dark:border-rose-900/40 font-semibold flex items-center gap-1 w-fit py-0.5">
            <XCircle className="h-3 w-3 text-rose-500" /> {t('leave.rejected')}
          </Badge>
        );
    }
  };

  const formatDateStr = (dateStr: string) => {
    try {
      const d = new Date(dateStr);
      return `${d.toLocaleDateString('vi-VN')} ${d.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}`;
    } catch (_) {
      return dateStr;
    }
  };

  const columns = [
    {
      header: t('leave.requester'),
      accessorKey: 'fullName',
      cell: (item: LeaveRequestDto) => <span className="font-semibold">{item.fullName || t('leave.me')}</span>,
    },
    {
      header: t('leave.leaveType'),
      accessorKey: 'leaveType',
      cell: (item: LeaveRequestDto) => getLeaveTypeBadge(item.leaveType),
    },
    {
      header: t('common.time'),
      accessorKey: 'startDate',
      cell: (item: LeaveRequestDto) => (
        <span className="font-medium text-[11px] text-zinc-600 dark:text-zinc-400">
          {t('leave.fromDate', { date: formatDateStr(item.startDate) })}<br />
          {t('leave.toDate', { date: formatDateStr(item.endDate) })}
        </span>
      ),
    },
    {
      header: t('leave.days'),
      accessorKey: 'totalDays',
      cell: (item: LeaveRequestDto) => <span className="font-bold">{t('common.nDays', { n: item.totalDays })}</span>,
    },
    {
      header: t('leave.reasonForLeave'),
      accessorKey: 'reason',
    },
    {
      header: t('common.status'),
      accessorKey: 'status',
      cell: (item: LeaveRequestDto) => getStatusBadge(item.status),
    },
    {
      header: t('leave.actions'),
      accessorKey: 'actions',
      cell: (item: LeaveRequestDto) => {
        const canApprove =
          (item.status === 'PENDING' && hasPermission('LEAVE_APPROVE_PRELIMINARY')) ||
          (item.status === 'APPROVED_BY_PM' && hasPermission('LEAVE_APPROVE')) ||
          (item.status === 'PENDING' && hasPermission('LEAVE_APPROVE'));

        if (canApprove) {
          return (
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="xs"
                onClick={() => handleApprove(item.id)}
                className="bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100 hover:text-emerald-800 dark:bg-emerald-950/20 dark:text-emerald-400 dark:border-emerald-900/50 text-[10px]"
              >
                {t('common.approve')}
              </Button>
              <Button
                variant="outline"
                size="xs"
                onClick={() => handleReject(item.id)}
                className="bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100 hover:text-rose-800 dark:bg-rose-950/20 dark:text-rose-400 dark:border-rose-900/50 text-[10px]"
              >
                {t('status.rejected')}
              </Button>
            </div>
          );
        }
        return <span className="text-zinc-400 dark:text-zinc-600 font-medium text-[10px]">{t('leave.unavailable')}</span>;
      },
    },
  ];

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">{t('leave.leaveRequests')}</h2>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            {t('leave.viewYourAnnualLeave')}
          </p>
        </div>

        {/* Submit Leave Dialog Form */}
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button className="rounded-xl bg-zinc-900 text-white hover:bg-zinc-800 dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200 font-semibold gap-2 py-5 px-5 text-xs tracking-wider uppercase">
              <Plus className="h-4 w-4" /> {t('leave.createLeaveRequest')}
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-md rounded-2xl dark:border-zinc-800 dark:bg-zinc-950">
            <form onSubmit={handleSubmit}>
              <DialogHeader>
                <DialogTitle className="text-base font-bold text-zinc-900 dark:text-zinc-50">{t('leave.createNewLeaveRequest')}</DialogTitle>
                <DialogDescription className="text-xxs text-zinc-400">
                  {t('leave.pleaseFillInThe')}
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-4 py-4">
                <div className="space-y-2">
                  <Label htmlFor="leave-type" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">{t('leave.leaveType2')}</Label>
                  <Select
                    value={leaveType}
                    onValueChange={(val) => setLeaveType(val as LeaveRequestDto['leaveType'])}
                    disabled={isSubmitting}
                  >
                    <SelectTrigger id="leave-type" className="rounded-xl dark:border-zinc-800 dark:bg-zinc-950">
                      <SelectValue placeholder={t('leave.selectLeaveType')} />
                    </SelectTrigger>
                    <SelectContent className="dark:bg-zinc-950 dark:border-zinc-800">
                      <SelectItem value="ANNUAL">{t('leave.annualLeaveReserve')}</SelectItem>
                      <SelectItem value="SICK">{t('leave.sickLeaveIllnessMedical')}</SelectItem>
                      <SelectItem value="UNPAID">{t('leave.unpaidLeave')}</SelectItem>
                      <SelectItem value="MATERNITY">{t('leave.maternityLeave')}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="start-date" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">{t('leave.startTime')}</Label>
                    <Input
                      id="start-date"
                      type="datetime-local"
                      value={startDate}
                      onChange={(e) => setStartDate(e.target.value)}
                      disabled={isSubmitting}
                      className="rounded-xl dark:border-zinc-800 dark:bg-zinc-950 text-xs"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="end-date" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">{t('leave.endTime')}</Label>
                    <Input
                      id="end-date"
                      type="datetime-local"
                      value={endDate}
                      onChange={(e) => setEndDate(e.target.value)}
                      disabled={isSubmitting}
                      className="rounded-xl dark:border-zinc-800 dark:bg-zinc-950 text-xs"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="total-days" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">{t('leave.actualLeaveDaysCalculated')}</Label>
                  <Input
                    id="total-days"
                    type="text"
                    value={t('leave.days2', { totalDays })}
                    disabled={true}
                    className="rounded-xl dark:border-zinc-800 dark:bg-zinc-900/50 text-xs font-bold font-mono text-indigo-500 dark:text-indigo-400 disabled:opacity-100"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="reason" className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">{t('leave.reasonForLeave')}</Label>
                  <Textarea
                    id="reason"
                    placeholder={t('leave.describeTheReasonFor')}
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    disabled={isSubmitting}
                    className="rounded-xl min-h-20 dark:border-zinc-800 dark:bg-zinc-950"
                  />
                </div>
              </div>

              <DialogFooter>
                <Button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full rounded-xl bg-zinc-900 text-white hover:bg-zinc-800 dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200 font-semibold gap-2 py-4"
                >
                  {isSubmitting ? (
                    <>{t('leave.submitting')}</>
                  ) : (
                    <>
                      <Send className="h-4 w-4" /> {t('leave.submitLeaveRequest')}
                    </>
                  )}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Quota Balances */}
      <div className="grid gap-6 sm:grid-cols-3">
        <Card className="dark:border-zinc-800 dark:bg-zinc-950/40">
          <CardContent className="p-6 flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-sky-50 text-sky-600 dark:bg-sky-950/20 dark:text-sky-400">
              <CalendarDays className="h-6 w-6" />
            </div>
            <div>
              <p className="text-xxs font-medium text-zinc-500 dark:text-zinc-400">{t('leave.leaveEntitlement')}</p>
              <h3 className="text-2xl font-bold text-zinc-900 dark:text-zinc-50">{t('common.nDays', { n: balance.totalAllowed })}</h3>
            </div>
          </CardContent>
        </Card>
        <Card className="dark:border-zinc-800 dark:bg-zinc-950/40">
          <CardContent className="p-6 flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-amber-50 text-amber-600 dark:bg-amber-950/20 dark:text-amber-400">
              <CalendarDays className="h-6 w-6" />
            </div>
            <div>
              <p className="text-xxs font-medium text-zinc-500 dark:text-zinc-400">{t('leave.leaveUsed')}</p>
              <h3 className="text-2xl font-bold text-zinc-900 dark:text-zinc-50">{t('common.nDays', { n: balance.used })}</h3>
            </div>
          </CardContent>
        </Card>
        <Card className="dark:border-zinc-800 dark:bg-zinc-950/40">
          <CardContent className="p-6 flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/20 dark:text-emerald-400">
              <CalendarDays className="h-6 w-6" />
            </div>
            <div>
              <p className="text-xxs font-medium text-zinc-500 dark:text-zinc-400">{t('leave.remainingAvailableLeave')}</p>
              <h3 className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">{t('common.nDays', { n: balance.remaining })}</h3>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Leave Requests Table */}
      <Card className="dark:border-zinc-800 dark:bg-zinc-950/40">
        <CardHeader>
          <CardTitle className="text-base font-bold text-zinc-900 dark:text-zinc-50">{t('leave.leaveRequestHistory')}</CardTitle>
          <CardDescription className="text-xxs text-zinc-400">{t('leave.listOfYourLeave')}</CardDescription>
        </CardHeader>
        <CardContent>
          <DataTable
            columns={columns}
            data={requests}
            searchKey="reason"
            searchPlaceholder={t('leave.searchByReason')}
            pageSize={5}
          />
        </CardContent>
      </Card>
    </div>
  );
}
