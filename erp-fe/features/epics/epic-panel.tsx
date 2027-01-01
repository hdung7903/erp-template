'use client';

import Link from 'next/link';
import { Layers } from 'lucide-react';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useI18n } from '@/lib/i18n';
import type { EpicDto } from '@/services/epic';
import { EpicProgressBar } from './epic-progress-bar';
import { NO_EPIC, issueProgress, safeColour } from './epic-utils';

interface EpicPanelProps {
  projectKey: string;
  epics: EpicDto[];
  /** null = no filter, NO_EPIC = epic-less issues, otherwise an epic id */
  filter: string | null;
  onFilter: (filter: string | null) => void;
}

/** Backlog side panel: pick an epic to filter the backlog by, with a compact progress bar per epic. */
export function EpicPanel({ projectKey, epics, filter, onFilter }: EpicPanelProps) {
  const { t } = useI18n();
  if (epics.length === 0) return null;

  const pill = (active: boolean) =>
    `rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
      active
        ? 'border-zinc-900 bg-zinc-900 text-white dark:border-white dark:bg-white dark:text-zinc-950'
        : 'border-zinc-200 text-zinc-600 hover:bg-zinc-50 dark:border-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-900'
    }`;

  return (
    <Card className="dark:border-zinc-800 dark:bg-zinc-950/40" data-testid="epic-panel">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between text-sm">
          <span className="flex items-center gap-2">
            <Layers className="h-4 w-4 text-zinc-400" /> {t('epics.panelTitle')}
          </span>
          <Link href={`/projects/${projectKey}/epics`} className="text-xs font-semibold text-indigo-600 hover:underline dark:text-indigo-400">
            {t('epics.manage')}
          </Link>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="flex flex-wrap gap-1.5" role="group" aria-label={t('epics.filterBy')}>
          <button type="button" aria-pressed={filter === null} className={pill(filter === null)} onClick={() => onFilter(null)}>
            {t('epics.filterAll')}
          </button>
          <button type="button" aria-pressed={filter === NO_EPIC} className={pill(filter === NO_EPIC)} onClick={() => onFilter(NO_EPIC)}>
            {t('epics.filterNone')}
          </button>
        </div>
        <ul className="grid gap-2 sm:grid-cols-2">
          {epics.map((e) => {
            const active = filter === e.id;
            return (
              <li key={e.id}>
                <button
                  type="button"
                  aria-pressed={active}
                  onClick={() => onFilter(active ? null : e.id)}
                  className={`w-full space-y-1.5 rounded-xl border px-3 py-2 text-left text-xs transition-colors ${
                    active ? 'border-zinc-900 dark:border-white' : 'border-zinc-100 hover:bg-zinc-50 dark:border-zinc-900/60 dark:hover:bg-zinc-900'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: safeColour(e.colour) }} aria-hidden />
                    <span className="font-mono text-[10px] text-zinc-500">{e.epicKey}</span>
                    <span className="flex-1 truncate font-semibold text-zinc-800 dark:text-zinc-100">{e.name}</span>
                    <span className="text-[10px] text-zinc-400">{e.doneIssueCount}/{e.issueCount}</span>
                  </span>
                  <EpicProgressBar
                    done={e.doneIssueCount}
                    total={e.issueCount}
                    colour={e.colour}
                    label={t('epics.progressLabel', { epicKey: e.epicKey, pct: issueProgress(e) })}
                  />
                </button>
              </li>
            );
          })}
        </ul>
      </CardContent>
    </Card>
  );
}
