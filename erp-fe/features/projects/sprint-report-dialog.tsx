'use client';

import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { Loader2 } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { queryKeys } from '@/lib/query-keys';
import { useI18n } from '@/lib/i18n';
import { projectService, type SprintReportItem } from '@/services/project';

interface SprintReportDialogProps {
  sprintId: string | null;
  onClose: () => void;
}

function Stat({ label, points, issues, tone }: { label: string; points: number; issues: number; tone?: string }) {
  const { t } = useI18n();
  return (
    <div className="rounded-xl border border-zinc-100 p-3 dark:border-zinc-900">
      <div className="text-[10px] font-semibold uppercase tracking-wide text-zinc-400">{label}</div>
      <div className={`text-lg font-bold ${tone ?? 'text-zinc-900 dark:text-zinc-50'}`}>{points}</div>
      <div className="text-[10px] text-zinc-400">{t('projects.reportIssuesCount', { n: issues })}</div>
    </div>
  );
}

function ItemList({ title, items }: { title: string; items: SprintReportItem[] }) {
  const { t } = useI18n();
  return (
    <section aria-label={title} className="space-y-1.5">
      <h3 className="flex items-center gap-2 text-xs font-bold text-zinc-700 dark:text-zinc-200">
        {title} <Badge className="border-0 bg-zinc-100 text-[9px] text-zinc-600 shadow-none dark:bg-zinc-900 dark:text-zinc-300">{items.length}</Badge>
      </h3>
      {items.length === 0 ? (
        <p className="text-[11px] text-zinc-400">{t('projects.reportNone')}</p>
      ) : (
        <ul className="space-y-1">
          {items.map((i) => (
            <li key={i.issueId} className="flex items-center gap-2 text-[11px]">
              <span className="font-mono font-semibold text-zinc-500">{i.issueKey}</span>
              <span className="flex-1 truncate text-zinc-800 dark:text-zinc-100" title={i.title}>{i.title}</span>
              <span className="font-mono text-zinc-400">{i.storyPoints} {t('projects.reportPointsShort')}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export function SprintReportDialog({ sprintId, onClose }: SprintReportDialogProps) {
  const { t } = useI18n();
  const { data: report, isLoading } = useQuery({
    queryKey: queryKeys.projects.sprintReport(sprintId ?? ''),
    queryFn: () => projectService.getSprintReport(sprintId!),
    enabled: !!sprintId,
  });

  return (
    <Dialog open={!!sprintId} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-2xl rounded-2xl dark:border-zinc-800 dark:bg-zinc-950">
        <DialogHeader>
          <DialogTitle className="text-base font-bold">
            {t('projects.sprintReportTitle', { name: report?.sprintName ?? '' })}
          </DialogTitle>
          <DialogDescription className="text-xs text-zinc-400">
            {report?.goal || t('projects.noSprintGoalSet')}
          </DialogDescription>
        </DialogHeader>
        {isLoading || !report ? (
          <div className="flex items-center gap-2 text-sm text-zinc-500">
            <Loader2 className="h-4 w-4 animate-spin" /> {t('projects.reportLoading')}
          </div>
        ) : (
          <div className="space-y-4">
            {report.legacyData && (
              <p role="note" data-testid="sprint-report-legacy" className="rounded-lg bg-amber-50 px-3 py-2 text-[11px] text-amber-800 dark:bg-amber-950/30 dark:text-amber-300">
                {t('projects.reportLegacyData')}
              </p>
            )}
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
              <Stat label={t('projects.reportCommitted')} points={report.committedPoints} issues={report.committedIssues} />
              <Stat label={t('projects.reportAdded')} points={report.addedPoints} issues={report.addedIssues} tone="text-amber-600" />
              <Stat label={t('projects.reportRemoved')} points={report.removedPoints} issues={report.removedIssues} tone="text-rose-600" />
              <Stat label={t('projects.reportCompleted')} points={report.completedPoints} issues={report.completedIssues} tone="text-emerald-600" />
              <Stat label={t('projects.reportIncomplete')} points={report.incompletePoints} issues={report.incompleteIssues} />
            </div>
            <ItemList title={t('projects.reportCompleted')} items={report.completed} />
            <ItemList title={t('projects.reportIncomplete')} items={report.incomplete} />
            <ItemList title={t('projects.reportAdded')} items={report.added} />
            <ItemList title={t('projects.reportRemoved')} items={report.removed} />
          </div>
        )}
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>{t('projects.reportClose')}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
