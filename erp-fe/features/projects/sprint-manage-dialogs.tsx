'use client';

import React, { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { format } from 'date-fns';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { queryKeys } from '@/lib/query-keys';
import { useI18n } from '@/lib/i18n';
import { projectService, type SprintDto } from '@/services/project';

interface DialogProps {
  sprint: SprintDto | null;
  onClose: () => void;
  onChanged?: () => void | Promise<void>;
}

function useInvalidate(onChanged?: () => void | Promise<void>) {
  const queryClient = useQueryClient();
  return async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: queryKeys.projects.all }),
      queryClient.invalidateQueries({ queryKey: queryKeys.issues.all }),
    ]);
    await onChanged?.();
  };
}

const dateOnly = (iso?: string | null) => (iso ? format(new Date(iso), 'yyyy-MM-dd') : '');

export function EditSprintDialog({ sprint, onClose, onChanged }: DialogProps) {
  return (
    <Dialog open={!!sprint} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-md rounded-2xl dark:border-zinc-800 dark:bg-zinc-950">
        {/* Keyed so the form state re-initialises from the sprint each time it opens. */}
        {sprint && <EditSprintForm key={sprint.id} sprint={sprint} onClose={onClose} onChanged={onChanged} />}
      </DialogContent>
    </Dialog>
  );
}

function EditSprintForm({ sprint, onClose, onChanged }: DialogProps & { sprint: SprintDto }) {
  const { t } = useI18n();
  const invalidate = useInvalidate(onChanged);
  const [name, setName] = useState(sprint.name);
  const [goal, setGoal] = useState(sprint.goal ?? '');
  const [startDate, setStartDate] = useState(dateOnly(sprint.startDate));
  const [endDate, setEndDate] = useState(dateOnly(sprint.endDate));
  const [capacity, setCapacity] = useState(sprint.capacityPoints != null ? String(sprint.capacityPoints) : '');

  const save = useMutation({
    mutationFn: () =>
      projectService.updateSprint(sprint.id, {
        name: name.trim(),
        goal: goal.trim() || null,
        startDate: startDate || null,
        endDate: endDate || null,
        capacityPoints: capacity.trim() === '' ? null : Number(capacity),
      }),
    onSuccess: async () => {
      toast.success(t('projects.sprintUpdated'));
      await invalidate();
      onClose();
    },
  });

  const invalidRange = !!startDate && !!endDate && endDate < startDate;
  const invalidCapacity = capacity.trim() !== '' && !(Number.isInteger(Number(capacity)) && Number(capacity) >= 0);

  return (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            save.mutate(undefined, { onError: () => undefined /* apiFetch already displayed the error */ });
          }}
          className="space-y-4"
        >
          <DialogHeader>
            <DialogTitle className="text-base font-bold">{t('projects.editSprint')}</DialogTitle>
            <DialogDescription className="text-xs text-zinc-400">{t('projects.editSprintDesc')}</DialogDescription>
          </DialogHeader>
          <div className="space-y-1.5">
            <Label htmlFor="edit-sprint-name" className="text-xs">{t('projects.sprintName')}</Label>
            <Input id="edit-sprint-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={100} required />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="edit-sprint-goal" className="text-xs">{t('projects.sprintGoal2')}</Label>
            <Textarea id="edit-sprint-goal" value={goal} onChange={(e) => setGoal(e.target.value)} rows={3} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="edit-sprint-start" className="text-xs">{t('projects.start')}</Label>
              <Input id="edit-sprint-start" type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="edit-sprint-end" className="text-xs">{t('projects.end')}</Label>
              <Input id="edit-sprint-end" type="date" value={endDate} min={startDate} onChange={(e) => setEndDate(e.target.value)} />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="edit-sprint-capacity" className="text-xs">{t('projects.sprintCapacity')}</Label>
            <Input id="edit-sprint-capacity" type="number" min={0} step={1} value={capacity} onChange={(e) => setCapacity(e.target.value)} />
          </div>
          {invalidRange && <p className="text-xs text-rose-500" role="alert">{t('projects.sprintDateRangeInvalid')}</p>}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>{t('projects.cancel')}</Button>
            <Button type="submit" disabled={save.isPending || !name.trim() || invalidRange || invalidCapacity}>
              {save.isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" />} {t('projects.saveSprint')}
            </Button>
          </DialogFooter>
        </form>
  );
}

export function DeleteSprintDialog({ sprint, onClose, onChanged }: DialogProps) {
  const { t } = useI18n();
  const invalidate = useInvalidate(onChanged);
  const remove = useMutation({
    mutationFn: () => projectService.deleteSprint(sprint!.id),
    onSuccess: async () => {
      toast.success(t('projects.sprintDeleted'));
      await invalidate();
      onClose();
    },
  });

  return (
    <Dialog open={!!sprint} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-md rounded-2xl dark:border-zinc-800 dark:bg-zinc-950">
        <DialogHeader>
          <DialogTitle className="text-base font-bold">{t('projects.deleteSprintTitle', { name: sprint?.name ?? '' })}</DialogTitle>
          <DialogDescription className="text-xs text-zinc-400">
            {t('projects.deleteSprintDesc', { n: sprint?.totalIssues ?? 0 })}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>{t('projects.cancel')}</Button>
          <Button
            type="button"
            variant="destructive"
            disabled={remove.isPending}
            onClick={() => remove.mutate(undefined, { onError: () => undefined })}
          >
            {remove.isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" />} {t('projects.deleteSprintConfirm')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
