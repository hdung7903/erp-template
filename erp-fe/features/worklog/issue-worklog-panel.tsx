'use client';

import React, { useMemo, useState } from 'react';
import { queryKeys } from '@/lib/query-keys';
import { useLoader } from '@/hooks/use-loader';
import { format } from 'date-fns';
import { Clock, Loader2, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import { useAuth } from '@/hooks/use-auth';
import { worklogService, type WorkLogDto } from '@/services/worklog';
import { useI18n } from '@/lib/i18n';

interface IssueWorklogPanelProps {
  issueId: string;
  estimatedHours?: number | null;
  /** Called after a worklog is added/removed so the parent can refresh actual hours */
  onChanged?: () => void;
}

const formatHours = (h: number) => `${Number(h).toLocaleString('vi-VN', { maximumFractionDigits: 2 })}h`;

export function IssueWorklogPanel({ issueId, estimatedHours, onChanged }: IssueWorklogPanelProps) {
  const { t } = useI18n();
  const { user, hasPermission } = useAuth();
  const canLog = hasPermission('WORKLOG_LOG');
  const canManageAll = hasPermission('WORKLOG_MANAGE_ALL');

  const [submitting, setSubmitting] = useState(false);
  const [hours, setHours] = useState('1');
  const [workDate, setWorkDate] = useState(() => format(new Date(), 'yyyy-MM-dd'));
  const [description, setDescription] = useState('');

  const { data, loading, reload: refresh } = useLoader(queryKeys.issues.worklogs(issueId), () =>
    worklogService.getIssueWorkLogs(issueId),
  );
  const logs: WorkLogDto[] = useMemo(() => data ?? [], [data]);

  const totalHours = logs.reduce((sum, l) => sum + Number(l.hours), 0);
  const estimate = estimatedHours ? Number(estimatedHours) : 0;
  const progress = estimate > 0 ? Math.min(100, Math.round((totalHours / estimate) * 100)) : 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const value = Number(hours);
    if (!Number.isFinite(value) || value <= 0 || value > 24) {
      toast.error(t('timesheet.hoursMustBeBetween'));
      return;
    }
    setSubmitting(true);
    try {
      await worklogService.logWork(issueId, {
        workDate,
        hours: value,
        description: description.trim() || undefined,
      });
      toast.success(t('timesheet.logged', { n1: formatHours(value) }));
      setDescription('');
      await refresh();
      onChanged?.();
    } catch {
      // handled by apiFetch
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await worklogService.deleteWorkLog(id);
      toast.success(t('timesheet.timeEntryDeleted'));
      await refresh();
      onChanged?.();
    } catch {
      // handled by apiFetch
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 flex items-center gap-1">
          <Clock className="h-3 w-3" /> {t('timesheet.workingTime')}
        </span>
        <span className="text-xxs font-semibold text-zinc-600 dark:text-zinc-300">
          {formatHours(totalHours)}
          {estimate > 0 && <span className="text-zinc-400"> / {formatHours(estimate)}</span>}
        </span>
      </div>
      {estimate > 0 && (
        <Progress
          value={progress}
          className={totalHours > estimate ? '[&>div]:bg-rose-500' : undefined}
          aria-label={t('timesheet.loggedHoursVsEstimate')}
        />
      )}

      {canLog && (
        <form onSubmit={handleSubmit} className="space-y-2 rounded-xl border border-zinc-100 dark:border-zinc-900/60 bg-white dark:bg-zinc-950 p-2.5">
          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1">
              <Label htmlFor="wl-date" className="text-[10px] text-zinc-400">{t('timesheet.date')}</Label>
              <Input
                id="wl-date"
                type="date"
                value={workDate}
                max={format(new Date(), 'yyyy-MM-dd')}
                onChange={(e) => setWorkDate(e.target.value)}
                className="h-8 rounded-lg text-xxs"
                required
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="wl-hours" className="text-[10px] text-zinc-400">{t('timesheet.hours')}</Label>
              <Input
                id="wl-hours"
                type="number"
                min={0.25}
                max={24}
                step={0.25}
                value={hours}
                onChange={(e) => setHours(e.target.value)}
                className="h-8 rounded-lg text-xxs"
                required
              />
            </div>
          </div>
          <Input
            placeholder={t('timesheet.whatDidYouWork')}
            value={description}
            maxLength={500}
            onChange={(e) => setDescription(e.target.value)}
            className="h-8 rounded-lg text-xxs"
          />
          <Button type="submit" size="sm" disabled={submitting} className="w-full h-8 rounded-lg text-xxs gap-1">
            {submitting ? <Loader2 className="h-3 w-3 animate-spin" /> : <Plus className="h-3 w-3" />}
            {t('timesheet.logTime')}
          </Button>
        </form>
      )}

      <div className="space-y-1.5 max-h-48 overflow-y-auto">
        {loading ? (
          <p className="text-xxs text-zinc-400">{t('common.loading2')}</p>
        ) : logs.length === 0 ? (
          <p className="text-xxs text-zinc-400">{t('timesheet.noTimeLoggedYet')}</p>
        ) : (
          logs.map((log) => (
            <div key={log.id} className="flex items-start justify-between gap-2 text-xxs">
              <div className="min-w-0">
                <p className="font-semibold text-zinc-700 dark:text-zinc-300 truncate">
                  {log.userName} · {formatHours(log.hours)}
                </p>
                <p className="text-[9px] text-zinc-400 truncate">
                  {new Date(log.workDate).toLocaleDateString('vi-VN')}
                  {log.description ? ` — ${log.description}` : ''}
                </p>
              </div>
              {(canManageAll || log.userId === user?.id) && (
                <button
                  type="button"
                  onClick={() => handleDelete(log.id)}
                  className="text-zinc-400 hover:text-rose-500 shrink-0"
                  aria-label={t('timesheet.deleteTimeEntry')}
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
