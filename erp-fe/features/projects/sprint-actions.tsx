'use client';

import React, { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '@/lib/query-keys';
import { addDays, format } from 'date-fns';
import { CheckCircle2, Loader2, Play, Plus } from 'lucide-react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { PermissionGate } from '@/components/shared/permission-gate';
import { projectService, type SprintDto } from '@/services/project';
import { useI18n } from '@/lib/i18n';
import { SprintReportDialog } from '@/features/projects/sprint-report-dialog';

interface SprintActionsProps {
  projectId: string;
  sprints: SprintDto[];
  /** Reload board data after any lifecycle change */
  /** Optional extra callback; project and issue queries are invalidated by the dialogs themselves. */
  onChanged?: () => void | Promise<void>;
}

const BACKLOG = '__backlog__';

export function SprintActions({ projectId, sprints, onChanged }: SprintActionsProps) {
  const { t } = useI18n();
  const active = sprints.find((s) => s.status === 'ACTIVE') ?? null;
  const planned = sprints.filter((s) => s.status === 'PLANNING');
  const nextPlanned = planned[0] ?? null;

  const [createOpen, setCreateOpen] = useState(false);
  const [completeOpen, setCompleteOpen] = useState(false);

  const today = new Date();
  const [name, setName] = useState('');
  const [goal, setGoal] = useState('');
  const [startDate, setStartDate] = useState(format(today, 'yyyy-MM-dd'));
  const [endDate, setEndDate] = useState(format(addDays(today, 13), 'yyyy-MM-dd'));
  const [moveTarget, setMoveTarget] = useState<string>(BACKLOG);
  const [capacity, setCapacity] = useState('');
  const [reportSprintId, setReportSprintId] = useState<string | null>(null);

  const queryClient = useQueryClient();
  const sprintAction = useMutation({
    mutationFn: (action: () => Promise<unknown>) => action(),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.projects.all }),
        queryClient.invalidateQueries({ queryKey: queryKeys.issues.all }),
      ]);
      await onChanged?.();
    },
  });
  const busy = sprintAction.isPending;

  const run = async (action: () => Promise<unknown>, success: string) => {
    try {
      await sprintAction.mutateAsync(action);
      toast.success(success);
      return true;
    } catch {
      return false; // apiFetch already displayed the error
    }
  };

  const openCreate = () => {
    setName(`Sprint ${sprints.length + 1}`);
    setGoal('');
    setCapacity('');
    setCreateOpen(true);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const ok = await run(
      () => projectService.createSprint(projectId, { name: name.trim(), goal: goal.trim() || undefined, startDate, endDate,
        capacityPoints: capacity.trim() === '' ? undefined : Number(capacity) }),
      t('projects.newSprintCreated'),
    );
    if (ok) setCreateOpen(false);
  };

  const handleComplete = async () => {
    const completedId = active!.id;
    const ok = await run(
      () => projectService.completeSprint(completedId, moveTarget === BACKLOG ? undefined : moveTarget),
      t('projects.sprintCompleted'),
    );
    if (ok) {
      setCompleteOpen(false);
      setReportSprintId(completedId); // show the sprint report right after completing
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <PermissionGate allowedPermissions={['SPRINT_CREATE']}>
        <Button type="button" variant="outline" onClick={openCreate} className="rounded-xl text-xs font-semibold gap-1.5">
          <Plus className="h-3.5 w-3.5" /> {t('projects.createSprint')}
        </Button>
      </PermissionGate>

      <PermissionGate allowedPermissions={['SPRINT_START']}>
        {active ? (
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              setMoveTarget(nextPlanned?.id ?? BACKLOG);
              setCompleteOpen(true);
            }}
            className="rounded-xl text-xs font-semibold gap-1.5"
          >
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" /> {t('projects.completeSprint')}
          </Button>
        ) : nextPlanned ? (
          <Button
            type="button"
            disabled={busy}
            onClick={() => run(() => projectService.startSprint(nextPlanned.id), t('projects.started', { name: nextPlanned.name }))}
            className="rounded-xl text-xs font-semibold gap-1.5"
          >
            {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Play className="h-3.5 w-3.5" />}
            {t('projects.startSprintName', { name: nextPlanned.name })}
          </Button>
        ) : null}
      </PermissionGate>

      {/* Create sprint */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="sm:max-w-md rounded-2xl dark:border-zinc-800 dark:bg-zinc-950">
          <form onSubmit={handleCreate} className="space-y-4">
            <DialogHeader>
              <DialogTitle className="text-base font-bold">{t('projects.createNewSprint')}</DialogTitle>
              <DialogDescription className="text-xs text-zinc-400">
                {t('projects.aSprintIsCreated')}
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-1.5">
              <Label htmlFor="sprint-name" className="text-xs">{t('projects.sprintName')}</Label>
              <Input id="sprint-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={100} required />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="sprint-goal" className="text-xs">{t('projects.sprintGoal2')}</Label>
              <Textarea id="sprint-goal" value={goal} onChange={(e) => setGoal(e.target.value)} rows={3} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="sprint-start" className="text-xs">{t('projects.start')}</Label>
                <Input id="sprint-start" type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="sprint-end" className="text-xs">{t('projects.end')}</Label>
                <Input id="sprint-end" type="date" value={endDate} min={startDate} onChange={(e) => setEndDate(e.target.value)} />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="sprint-capacity" className="text-xs">{t('projects.sprintCapacity')}</Label>
              <Input id="sprint-capacity" type="number" min={0} step={1} value={capacity} onChange={(e) => setCapacity(e.target.value)} />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>{t('projects.cancel')}</Button>
              <Button type="submit" disabled={busy || !name.trim()}>
                {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" />} {t('projects.createSprint')}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Complete sprint */}
      <Dialog open={completeOpen} onOpenChange={setCompleteOpen}>
        <DialogContent className="sm:max-w-md rounded-2xl dark:border-zinc-800 dark:bg-zinc-950">
          <DialogHeader>
            <DialogTitle className="text-base font-bold">{t('projects.completeSprintName', { name: active?.name ?? '' })}</DialogTitle>
            <DialogDescription className="text-xs text-zinc-400">
              {active
                ? t('projects.storyPointsDoneIssues', { completedPoints: active.completedPoints, totalPoints: active.totalPoints })
                : ''}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-1.5">
            <Label htmlFor="move-target" className="text-xs">{t('projects.moveIncompleteIssuesTo')}</Label>
            <select
              id="move-target"
              value={moveTarget}
              onChange={(e) => setMoveTarget(e.target.value)}
              className="w-full h-9 rounded-md border border-input bg-transparent px-3 text-sm dark:bg-zinc-950"
            >
              <option value={BACKLOG}>Product Backlog</option>
              {planned.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setCompleteOpen(false)}>{t('projects.cancel')}</Button>
            <Button type="button" disabled={busy} onClick={handleComplete}>
              {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" />} {t('projects.done')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <SprintReportDialog sprintId={reportSprintId} onClose={() => setReportSprintId(null)} />
    </div>
  );
}
