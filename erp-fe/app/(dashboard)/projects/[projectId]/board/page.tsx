'use client';

import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '@/lib/query-keys';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { LineChart as LineChartIcon } from 'lucide-react';
import { toast } from 'sonner';
import { projectService, type SprintDto } from '@/services/project';
import { issueService } from '@/services/issue';
import { SprintActions } from '@/features/projects/sprint-actions';
import { useRealtimeEvent } from '@/hooks/use-realtime-event';
import { useDemoLockdown } from '@/hooks/use-demo-lockdown';
import type { KanbanIssue, SprintInfo } from '@/features/board/types';
import { statusColumnTitle } from '@/features/board/issue-badges';
import { KanbanColumn, WipBadge } from '@/features/board/kanban-column';
import { BoardFilterBar } from '@/features/board/board-filter-bar';
import { WipLimitsDialog } from '@/features/board/wip-limits-dialog';
import {
  applyBoardFilters,
  groupSwimlanes,
  parseBoardParams,
  serializeBoardParams,
  wouldExceedWip,
  type BoardFilters,
  type Swimlane,
} from '@/features/board/board-filters';
import { useAuth } from '@/hooks/use-auth';
import { CreateIssueDialog } from '@/features/board/create-issue-dialog';
import { BurndownDialog } from '@/features/board/burndown-dialog';
import { IssueDetailDialog } from '@/features/board/issue-detail-dialog';
import { useI18n } from '@/lib/i18n';
import { tr } from '@/lib/i18n/runtime';

interface BoardData {
  project: Awaited<ReturnType<typeof projectService.getProjectDetailByKey>>;
  issues: KanbanIssue[];
  sprints: SprintDto[];
  activeSprint: SprintDto | null;
}

/** Loads project, issues and (for Scrum) sprints; the Scrum board shows only the running sprint. */
async function fetchBoard(projectKey: string): Promise<BoardData> {
  const project = await projectService.getProjectDetailByKey(projectKey);
  const issuesDto = await issueService.getIssuesByProject(project.id);
  const mapped = issuesDto.map((iss): KanbanIssue => ({
    id: iss.id,
    key: iss.issueKey,
    title: iss.title,
    type: iss.issueType,
    priority: iss.priority,
    status: iss.status,
    points: iss.storyPoints || 0,
    sprintId: iss.sprintId,
    assigneeId: iss.assigneeId,
    assignee: {
      name: iss.assigneeName || tr('common.unassigned'),
      avatar: iss.assigneeAvatar || '',
    },
  }));
  if (project.methodology !== 'SCRUM') return { project, issues: mapped, sprints: [], activeSprint: null };
  try {
    const sprints = await projectService.getSprints(project.id);
    const running = sprints.find((s) => s.status === 'ACTIVE') || null;
    const current = running || sprints[sprints.length - 1] || null;
    // Without a running sprint, show everything not yet done
    const issues = running
      ? mapped.filter((i) => i.sprintId === running.id)
      : mapped.filter((i) => i.status !== 'DONE');
    return { project, issues, sprints, activeSprint: current };
  } catch (e) {
    console.error('Không thể tải dữ liệu Sprint', e);
    return { project, issues: mapped, sprints: [], activeSprint: null };
  }
}

const COLUMNS = [
  { status: 'TODO', dotColor: 'bg-zinc-400' },
  { status: 'IN_PROGRESS', dotColor: 'bg-sky-500' },
  { status: 'IN_REVIEW', dotColor: 'bg-amber-500' },
  { status: 'DONE', dotColor: 'bg-emerald-500' },
] as const;
const GRID_CLASS =
  '-mx-4 flex snap-x snap-mandatory items-start gap-4 overflow-x-auto px-4 pb-2 md:mx-0 md:grid md:grid-cols-4 md:gap-5 md:overflow-visible md:px-0 md:pb-0';

export default function KanbanBoardPage(props: { params: Promise<{ projectId: string }> }) {
  // useSearchParams needs a Suspense boundary
  return (
    <React.Suspense fallback={null}>
      <KanbanBoard {...props} />
    </React.Suspense>
  );
}

function KanbanBoard({ params }: { params: Promise<{ projectId: string }> }) {
  const { t } = useI18n();
  const resolvedParams = React.use(params);
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const boardKey = queryKeys.projects.board(resolvedParams.projectId);

  const [draggedIssueId, setDraggedIssueId] = useState<string | null>(null);
  const draggedRef = React.useRef(draggedIssueId);
  React.useEffect(() => {
    draggedRef.current = draggedIssueId;
  }, [draggedIssueId]);

  // Public demo has no WebSocket: poll every 30s and refetch when the tab regains focus instead.
  // Never refetch while a card is being dragged so the card does not jump away.
  const { locked } = useDemoLockdown();
  const { data: board } = useQuery({
    queryKey: boardKey,
    queryFn: () => fetchBoard(resolvedParams.projectId),
    staleTime: locked ? 0 : 30_000,
    refetchOnMount: 'always', // backlog edits do not invalidate this key
    refetchInterval: () => (locked && !draggedRef.current ? 30_000 : false),
    refetchOnWindowFocus: () => !draggedRef.current,
  });
  const project = board?.project ?? null;
  const issues = React.useMemo(() => board?.issues ?? [], [board]);
  const allSprints = React.useMemo(() => board?.sprints ?? [], [board]);
  const activeSprint = board?.activeSprint ?? null;

  // Quick filters and swimlanes live in the URL (?mine=1&assignee=..&type=..&priority=..&q=..&lanes=..)
  const { filters, lanes } = React.useMemo(() => parseBoardParams(searchParams), [searchParams]);
  const updateView = (nextFilters: BoardFilters, nextLanes: Swimlane) => {
    const qs = serializeBoardParams(nextFilters, nextLanes, new URLSearchParams(searchParams.toString()));
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };
  const visibleIssues = React.useMemo(() => applyBoardFilters(issues, filters, user?.id), [issues, filters, user?.id]);
  const assigneeOptions = React.useMemo(() => {
    const m = new Map<string, string>();
    issues.forEach((i) => i.assigneeId && m.set(i.assigneeId, i.assignee.name));
    return [...m].map(([id, name]) => ({ id, name })).sort((a, b) => a.name.localeCompare(b.name));
  }, [issues]);
  const laneGroups = React.useMemo(
    () => groupSwimlanes(visibleIssues, lanes, t('common.unassigned')),
    [visibleIssues, lanes, t],
  );

  // WIP limits per column
  const [isWipOpen, setIsWipOpen] = useState(false);
  const { data: wip } = useQuery({
    queryKey: queryKeys.projects.wipLimits(project?.id ?? ''),
    queryFn: () => projectService.getWipLimits(project!.id),
    enabled: !!project?.id,
    staleTime: 30_000,
  });
  const limitOf = (status: KanbanIssue['status']) => wip?.limits.find((l) => l.status === status)?.limit ?? null;
  const countOf = (status: KanbanIssue['status']) => issues.filter((i) => i.status === status).length;

  const sprint: SprintInfo = React.useMemo(() => {
    if (project && project.methodology !== 'SCRUM') {
      return {
        name: 'Continuous Delivery (Kanban)',
        goal: tr('projects.continuousFeatureDevelopmentAnd'),
        startDate: project.startDate,
        endDate: tr('projects.unlimited'),
        status: 'ACTIVE',
      };
    }
    if (activeSprint) {
      return {
        name: activeSprint.name,
        goal: activeSprint.goal || tr('projects.noSprintGoalSet'),
        startDate: activeSprint.startDate ? new Date(activeSprint.startDate).toLocaleDateString('vi-VN') : '-',
        endDate: activeSprint.endDate ? new Date(activeSprint.endDate).toLocaleDateString('vi-VN') : tr('projects.undefined'),
        status: activeSprint.status,
      };
    }
    return {
      name: tr('projects.sprint1Current'),
      goal: tr('projects.goalKickOffThe'),
      startDate: '-',
      endDate: '-',
      status: 'ACTIVE',
    };
  }, [project, activeSprint]);

  // Issue detail dialog (data is fetched by the dialog itself)
  const [selectedIssueId, setSelectedIssueId] = useState<string | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);

  // Burndown report
  const [isBurndownOpen, setIsBurndownOpen] = useState(false);
  const burndownQuery = useQuery({
    queryKey: queryKeys.projects.burndown(activeSprint?.id ?? ''),
    queryFn: () => projectService.getBurndown(activeSprint!.id),
    enabled: isBurndownOpen && !!activeSprint,
    staleTime: 0,
  });

  const refreshBoard = React.useCallback(
    () => queryClient.invalidateQueries({ queryKey: queryKeys.projects.all }),
    [queryClient],
  );

  // Live updates: another user moved/edited an issue or started/completed a sprint
  const reloadTimer = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  useRealtimeEvent(['ISSUE_CHANGED', 'SPRINT_CHANGED'], (ev) => {
    if (project && ev.projectId && ev.projectId !== project.id) return;
    if (reloadTimer.current) clearTimeout(reloadTimer.current);
    reloadTimer.current = setTimeout(() => {
      if (!draggedRef.current) void queryClient.invalidateQueries({ queryKey: boardKey });
    }, 400);
  });
  React.useEffect(() => () => {
    if (reloadTimer.current) clearTimeout(reloadTimer.current);
  }, []);

  // Optimistic move: the card jumps to its new column at once and rolls back if the call fails
  const moveMutation = useMutation({
    mutationFn: ({ id, nextStatus }: { id: string; nextStatus: KanbanIssue['status'] }) =>
      issueService.updateIssueStatus(id, nextStatus),
    onMutate: async ({ id, nextStatus }) => {
      await queryClient.cancelQueries({ queryKey: boardKey });
      const previous = queryClient.getQueryData<BoardData>(boardKey);
      if (previous) {
        queryClient.setQueryData<BoardData>(boardKey, {
          ...previous,
          issues: previous.issues.map((i) => (i.id === id ? { ...i, status: nextStatus } : i)),
        });
      }
      return { previousStatus: previous?.issues.find((i) => i.id === id)?.status };
    },
    onError: (err, { id }, ctx) => {
      console.error('Lỗi di chuyển thẻ', err);
      // Restore only this card so concurrent optimistic moves of other cards are kept
      const previousStatus = ctx?.previousStatus;
      if (!previousStatus) return;
      queryClient.setQueryData<BoardData>(boardKey, (current) =>
        current
          ? { ...current, issues: current.issues.map((i) => (i.id === id ? { ...i, status: previousStatus } : i)) }
          : current,
      );
    },
    onSuccess: (updated, { nextStatus }) => {
      toast.success(t('projects.movedToColumn', { issueKey: updated.issueKey, n2: statusColumnTitle(nextStatus) }));
    },
    onSettled: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.projects.all }),
        queryClient.invalidateQueries({ queryKey: queryKeys.issues.all }),
      ]),
  });

  const moveStatus = async (id: string, nextStatus: KanbanIssue['status']) => {
    // Jira behaviour: moving into a full column is allowed, but warns
    const moving = issues.find((i) => i.id === id);
    if (moving && moving.status !== nextStatus && wouldExceedWip(countOf(nextStatus), limitOf(nextStatus))) {
      toast.warning(t('board.wipWarning', { column: statusColumnTitle(nextStatus), limit: limitOf(nextStatus) ?? 0 }));
    }
    try {
      await moveMutation.mutateAsync({ id, nextStatus });
    } catch {
      // already logged and rolled back in onError
    }
  };

  const handleOpenBurndown = () => {
    if (!activeSprint) {
      toast.error(t('projects.theProjectHasNo'));
      return;
    }
    setIsBurndownOpen(true);
  };

  const handleOpenDetail = (issueId: string) => {
    setSelectedIssueId(issueId);
    setIsDetailOpen(true);
  };

  return (
    <div className="space-y-8">
      {/* Header Info */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <h2 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">{t('projects.sprintKanbanBoard')}</h2>
            <Badge className="bg-emerald-50 text-emerald-700 hover:bg-emerald-50 dark:bg-emerald-950/20 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-900/50 font-bold text-xxxxs">
              {t('projects.active')}
            </Badge>
          </div>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            {t('projects.project')} <span className="font-semibold text-zinc-800 dark:text-zinc-200">{resolvedParams.projectId}</span> | Sprint: {sprint.name}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link href={`/projects/${resolvedParams.projectId}/backlog`}>
            <Button variant="outline" className="rounded-xl border-zinc-200 text-xs dark:border-zinc-800 dark:bg-zinc-950">
              Backlog
            </Button>
          </Link>
          <Button
            type="button"
            variant="outline"
            onClick={handleOpenBurndown}
            className="rounded-xl border-zinc-200 text-xs dark:border-zinc-800 dark:bg-zinc-950"
          >
            {t('projects.burndownChart')}
          </Button>

          <CreateIssueDialog project={project} onCreated={refreshBoard} />
        </div>
      </div>

      {/* Sprint Info */}
      <Card className="dark:border-zinc-800 dark:bg-zinc-950/40">
        <CardContent className="p-5 flex flex-col md:flex-row gap-4 justify-between items-start md:items-center">
          <div className="space-y-1.5 max-w-2xl">
            <h4 className="text-xs font-bold text-zinc-800 dark:text-zinc-200 flex items-center gap-1.5">
              {t('projects.sprintGoal')}
            </h4>
            <p className="text-xxs text-zinc-500 dark:text-zinc-400 leading-normal">{sprint.goal}</p>
          </div>
          <div className="text-right shrink-0 flex items-center gap-4">
            <div>
              <p className="text-xxs text-zinc-400 dark:text-zinc-500">{t('projects.timeFrame')}</p>
              <p className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                {t('projects.dateRange', { start: sprint.startDate, end: sprint.endDate })}
              </p>
            </div>
            {project?.methodology === 'SCRUM' && project?.id && (
              <SprintActions projectId={project.id} sprints={allSprints} onChanged={refreshBoard} />
            )}
            <Button
              type="button"
              variant="outline"
              onClick={handleOpenBurndown}
              className="rounded-xl text-xs font-semibold gap-1.5 shrink-0"
            >
              <LineChartIcon className="h-3.5 w-3.5 text-indigo-500" />
              {t('projects.burndownChart')}
            </Button>
          </div>
        </CardContent>
      </Card>

      <BurndownDialog open={isBurndownOpen} onOpenChange={setIsBurndownOpen} burndown={burndownQuery.data ?? null} isLoading={burndownQuery.isFetching} />

      <BoardFilterBar
        filters={filters}
        onFiltersChange={(f) => updateView(f, lanes)}
        lanes={lanes}
        onLanesChange={(l) => updateView(filters, l)}
        assignees={assigneeOptions}
        onEditWip={project ? () => setIsWipOpen(true) : undefined}
      />
      <WipLimitsDialog open={isWipOpen} onOpenChange={setIsWipOpen} projectId={project?.id} data={wip} />

      {/* Kanban Board Grid */}
      {lanes === 'none' ? (
        <div data-testid="kanban-board" className={GRID_CLASS}>
          {COLUMNS.map((c) => (
            <KanbanColumn
              key={c.status}
              status={c.status}
              dotColor={c.dotColor}
              issues={visibleIssues}
              wipLimit={limitOf(c.status)}
              totalCount={countOf(c.status)}
              onMove={moveStatus}
              onOpen={handleOpenDetail}
              draggedIssueId={draggedIssueId}
              onDragChange={setDraggedIssueId}
            />
          ))}
        </div>
      ) : (
        <div data-testid="kanban-board" className="space-y-4">
          <div className="hidden md:grid md:grid-cols-4 md:gap-5" data-testid="kanban-lane-header">
            {COLUMNS.map((c) => (
              <div key={c.status} className="flex items-center justify-between rounded-xl bg-zinc-100/50 px-4 py-2 dark:bg-zinc-900/30">
                <h4 className="text-xs font-bold text-zinc-800 dark:text-zinc-200">{statusColumnTitle(c.status)}</h4>
                <WipBadge status={c.status} count={countOf(c.status)} limit={limitOf(c.status)} />
              </div>
            ))}
          </div>
          {laneGroups.length === 0 && (
            <p className="py-6 text-center text-xs text-zinc-400">{t('board.noMatches')}</p>
          )}
          {laneGroups.map((lane) => (
            <section key={lane.id} data-testid={`kanban-lane-${lane.id}`} className="space-y-2">
              <h3 className="px-1 text-xs font-bold text-zinc-700 dark:text-zinc-300">
                {lanes === 'priority' ? t(`label.priority.${lane.label as KanbanIssue['priority']}`) : lane.label}
                <span className="ml-2 font-normal text-zinc-400">{lane.issues.length}</span>
              </h3>
              <div className={GRID_CLASS}>
                {COLUMNS.map((c) => (
                  <KanbanColumn
                    key={c.status}
                    compact
                    status={c.status}
                    dotColor={c.dotColor}
                    issues={lane.issues}
                    onMove={moveStatus}
                    onOpen={handleOpenDetail}
                    draggedIssueId={draggedIssueId}
                    onDragChange={setDraggedIssueId}
                  />
                ))}
              </div>
            </section>
          ))}
        </div>
      )}

      <IssueDetailDialog
        open={isDetailOpen}
        onOpenChange={setIsDetailOpen}
        issueId={selectedIssueId}
        issues={issues}
        onMove={moveStatus}
      />
    </div>
  );
}
