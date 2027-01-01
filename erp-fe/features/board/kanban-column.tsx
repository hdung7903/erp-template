'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { ArrowRight, RotateCcw } from 'lucide-react';
import type { KanbanIssue } from './types';
import { issueTypeBadge, priorityBadge, statusColumnTitle } from './issue-badges';
import { useI18n } from '@/lib/i18n';
import { wipState } from './board-filters';

interface KanbanColumnProps {
  status: KanbanIssue['status'];
  dotColor: string;
  issues: KanbanIssue[];
  onMove: (id: string, next: KanbanIssue['status']) => void;
  onOpen: (id: string) => void;
  /** Id of the card being dragged (null when idle); the page pauses live reloads meanwhile. */
  draggedIssueId: string | null;
  onDragChange: (id: string | null) => void;
  /** WIP limit of this column (null/undefined = none). */
  wipLimit?: number | null;
  /** Issues of this status on the whole board, ignoring filters and swimlanes; counted against the limit. */
  totalCount?: number;
  /** Swimlane rows: shorter column showing only the lane's own count (the limit lives in the lane header strip). */
  compact?: boolean;
}

/** Issue count of a column; shows `count/limit` and turns amber at the limit and red above it. */
export function WipBadge({ status, count, limit }: { status: KanbanIssue['status']; count: number; limit?: number | null }) {
  const { t } = useI18n();
  const wip = wipState(count, limit);
  return (
    <Badge
      data-testid={`kanban-count-${status}`}
      data-wip={wip}
      title={wip === 'over' ? t('board.wipExceeded') : undefined}
      className={`font-bold border-none text-xxxxs py-0 px-1.5 ${
        wip === 'over'
          ? 'bg-rose-100 hover:bg-rose-100 text-rose-700 dark:bg-rose-950/40 dark:text-rose-400'
          : wip === 'full'
            ? 'bg-amber-100 hover:bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400'
            : 'bg-zinc-200 hover:bg-zinc-200 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300'
      }`}
    >
      {limit ? `${count}/${limit}` : count}
    </Badge>
  );
}

export function KanbanColumn({ status: colStatus, dotColor: bgColor, issues, onMove, onOpen, draggedIssueId, onDragChange, wipLimit, totalCount, compact }: KanbanColumnProps) {
  const { t } = useI18n();
  const [dragOverColumn, setDragOverColumn] = useState<KanbanIssue['status'] | null>(null);
  const colIssues = issues.filter((iss) => iss.status === colStatus);
  const wipCount = totalCount ?? colIssues.length;
  const getNextStatuses = (current: KanbanIssue['status']): KanbanIssue['status'][] => {
    if (current === 'TODO') return ['IN_PROGRESS'];
    if (current === 'IN_PROGRESS') return ['IN_REVIEW'];
    if (current === 'IN_REVIEW') return ['TODO', 'DONE'];
    return ['IN_PROGRESS'];
  };

  return (
    <div 
      data-testid={`kanban-column-${colStatus}`}
      className={`flex flex-col ${compact ? 'h-auto min-h-40' : 'h-[650px]'} w-[85vw] max-w-sm shrink-0 snap-center md:w-full md:max-w-none md:shrink rounded-2xl bg-zinc-100/50 p-4 dark:bg-zinc-900/30 dark:border dark:border-zinc-800/40 transition-all duration-200 ${
        dragOverColumn === colStatus 
          ? 'border-2 border-dashed border-sky-500/80 bg-sky-50/10 dark:bg-sky-950/10 scale-[1.01]' 
          : ''
      }`}
      onDragOver={(e) => e.preventDefault()}
      onDragEnter={() => setDragOverColumn(colStatus)}
      onDragLeave={() => setDragOverColumn(null)}
      onDrop={(e) => {
        e.preventDefault();
        setDragOverColumn(null);
        const issueId = e.dataTransfer.getData('text/plain');
        if (issueId) {
          onMove(issueId, colStatus);
        }
      }}
    >
      {/* Column Title */}
      <div className="flex items-center justify-between mb-4 px-2">
        <div className="flex items-center gap-2">
          <div className={`h-2.5 w-2.5 rounded-full ${bgColor}`} />
          <h4 className="text-xs font-bold text-zinc-800 dark:text-zinc-200">
            {statusColumnTitle(colStatus)}
          </h4>
        </div>
        <WipBadge status={colStatus} count={compact ? colIssues.length : wipCount} limit={compact ? null : wipLimit} />
      </div>

      {/* Column Cards */}
      <div className="flex-1 overflow-y-auto space-y-3.5 pr-1">
        {colIssues.map((issue) => (
          <Card
            key={issue.id}
            className={`border border-zinc-200/80 bg-white hover:shadow-md transition-all duration-300 dark:border-zinc-800/60 dark:bg-zinc-950 cursor-pointer ${
              draggedIssueId === issue.id ? 'opacity-40 border-dashed border-zinc-300' : ''
            }`}
            onClick={() => onOpen(issue.id)}
            draggable={true}
            data-testid="kanban-card"
            onDragStart={(e) => {
              onDragChange(issue.id);
              e.dataTransfer.setData('text/plain', issue.id);
            }}
            onDragEnd={() => onDragChange(null)}
          >
            <CardContent className="p-4 flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 shrink-0">
                  {issueTypeBadge(issue.type)}
                  <span className="font-mono text-xxxxs font-bold text-zinc-400 dark:text-zinc-500 whitespace-nowrap">{issue.key}</span>
                </div>
                {priorityBadge(issue.priority)}
              </div>

              <p className="text-xs font-semibold leading-relaxed text-zinc-900 dark:text-zinc-100">
                {issue.title}
              </p>

              <div className="flex items-center justify-between border-t border-zinc-50 pt-3 dark:border-zinc-900/50">
                <div className="flex items-center gap-2">
                  <Avatar className="h-5.5 w-5.5 border border-zinc-100 dark:border-zinc-800">
                    <AvatarImage src={issue.assignee.avatar || undefined} />
                    <AvatarFallback className="text-xxxxs bg-zinc-100 font-bold dark:bg-zinc-900">
                      {issue.assignee.name.split(' ').pop()?.charAt(0)}
                    </AvatarFallback>
                  </Avatar>
                  <span className="text-xxxxs text-zinc-400 dark:text-zinc-500 font-medium truncate max-w-20">
                    {issue.assignee.name}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  {issue.points && (
                    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-zinc-100 font-mono text-xxxxs font-bold text-zinc-600 dark:bg-zinc-900 dark:text-zinc-400">
                      {issue.points}
                    </span>
                  )}

                  {/* Move Status Controls */}
                  <div className="flex gap-1">
                    {getNextStatuses(issue.status).map((nxt) => (
                      <Button
                        key={nxt}
                        variant="ghost"
                        size="icon"
                        onClick={(e) => {
                          e.stopPropagation();
                          onMove(issue.id, nxt);
                        }}
                        className="h-5 w-5 rounded hover:bg-zinc-100 dark:hover:bg-zinc-900"
                        title={t('projects.moveTo2', { n1: statusColumnTitle(nxt) })}
                      >
                        {nxt === 'TODO' ? (
                          <RotateCcw className="h-3 w-3 text-amber-500" />
                        ) : (
                          <ArrowRight className="h-3 w-3 text-emerald-500" />
                        )}
                      </Button>
                    ))}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}

        {colIssues.length === 0 && (
          <div className="flex h-24 items-center justify-center rounded-xl border border-dashed border-zinc-200 p-4 text-center dark:border-zinc-800">
            <span className="text-xxs text-zinc-400 dark:text-zinc-500">{t('projects.empty')}</span>
          </div>
        )}
      </div>
    </div>
  );
}
