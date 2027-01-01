'use client';

import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { projectService, type BoardStatus, type BoardWipLimits } from '@/services/project';
import { queryKeys } from '@/lib/query-keys';
import { useI18n } from '@/lib/i18n';
import { statusColumnTitle } from './issue-badges';

const STATUSES: BoardStatus[] = ['TODO', 'IN_PROGRESS', 'IN_REVIEW', 'DONE'];

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  projectId: string | undefined;
  data: BoardWipLimits | undefined;
}

/** Edits the per-column WIP limits. Members may open it read-only; the server enforces who can save. */
export function WipLimitsDialog({ open, onOpenChange, projectId, data }: Props) {
  const { t } = useI18n();
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{t('board.wipLimits')}</DialogTitle>
          <DialogDescription>{data?.canEdit ? t('board.wipHelp') : t('board.wipReadOnly')}</DialogDescription>
        </DialogHeader>
        {/* mounted only while open, so the inputs start from the latest saved limits */}
        <WipLimitsForm projectId={projectId} data={data} onClose={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  );
}

function WipLimitsForm({ projectId, data, onClose }: { projectId: string | undefined; data: BoardWipLimits | undefined; onClose: () => void }) {
  const { t } = useI18n();
  const queryClient = useQueryClient();
  const [values, setValues] = useState<Record<BoardStatus, string>>(() => {
    const init = { TODO: '', IN_PROGRESS: '', IN_REVIEW: '', DONE: '' } as Record<BoardStatus, string>;
    data?.limits.forEach((l) => {
      if (l.limit) init[l.status] = String(l.limit);
    });
    return init;
  });
  const canEdit = !!data?.canEdit;
  const invalid = STATUSES.some((s) => values[s] !== '' && !(Number.isInteger(Number(values[s])) && Number(values[s]) >= 1 && Number(values[s]) <= 999));

  const save = useMutation({
    mutationFn: () =>
      projectService.updateWipLimits(
        projectId!,
        STATUSES.map((s) => ({ status: s, limit: values[s] === '' ? null : Number(values[s]) })),
      ),
    onSuccess: async () => {
      toast.success(t('board.wipSaved'));
      await queryClient.invalidateQueries({ queryKey: queryKeys.projects.wipLimits(projectId!) });
      onClose();
    },
  });

  return (
    <>
      <div className="space-y-3">
        {STATUSES.map((s) => (
          <label key={s} className="flex items-center justify-between gap-3 text-xs font-semibold">
            <span>{statusColumnTitle(s)}</span>
            <Input
              type="number"
              min={1}
              max={999}
              inputMode="numeric"
              disabled={!canEdit}
              placeholder={t('board.noLimit')}
              aria-label={statusColumnTitle(s)}
              value={values[s]}
              onChange={(e) => setValues((v) => ({ ...v, [s]: e.target.value }))}
              className="h-8 w-28 text-xs"
            />
          </label>
        ))}
      </div>
      <DialogFooter>
        <Button type="button" variant="outline" onClick={onClose}>
          {t('common.cancel2')}
        </Button>
        {canEdit && (
          <Button type="button" disabled={invalid || save.isPending || !projectId} onClick={() => save.mutate()}>
            {t('board.save')}
          </Button>
        )}
      </DialogFooter>
    </>
  );
}
