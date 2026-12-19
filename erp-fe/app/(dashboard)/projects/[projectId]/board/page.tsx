'use client';

import { useAsyncEffect } from '@/hooks/use-async-effect';
import React, { useState } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { LineChart as LineChartIcon } from 'lucide-react';
import { toast } from 'sonner';
import { projectService, SprintDto, BurndownResponse, type ProjectDto } from '@/services/project';
import { issueService, type IssueDto } from '@/services/issue';
import { SprintActions } from '@/features/projects/sprint-actions';
import { useRealtimeEvent } from '@/hooks/use-realtime-event';
import { useDemoLockdown } from '@/hooks/use-demo-lockdown';
import type { KanbanIssue, SprintInfo } from '@/features/board/types';
import { statusColumnTitle } from '@/features/board/issue-badges';
import { KanbanColumn } from '@/features/board/kanban-column';
import { CreateIssueDialog } from '@/features/board/create-issue-dialog';
import { BurndownDialog } from '@/features/board/burndown-dialog';
import { IssueDetailDialog } from '@/features/board/issue-detail-dialog';
import { useI18n } from '@/lib/i18n';
import { tr } from '@/lib/i18n/runtime';

export default function KanbanBoardPage({ params }: { params: Promise<{ projectId: string }> }) {
  const { t } = useI18n();
  const resolvedParams = React.use(params);
  
  // State for project and board details
  const [project, setProject] = useState<ProjectDto | null>(null);
  const [sprint, setSprint] = useState<SprintInfo>({
    name: t('projects.sprint1Current'),
    goal: t('projects.goalKickOffThe'),
    startDate: '-',
    endDate: '-',
    status: 'ACTIVE',
  });
  const [issues, setIssues] = useState<KanbanIssue[]>([]);
  const [draggedIssueId, setDraggedIssueId] = useState<string | null>(null);
  const [, setIsLoading] = useState(false);

  // States for creating a new issue

  // States for issue details and comments
  const [selectedIssue, setSelectedIssue] = useState<IssueDto | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);

  // States for drag and drop

  // States for sprint & burndown report
  const [activeSprint, setActiveSprint] = useState<SprintDto | null>(null);
  const [allSprints, setAllSprints] = useState<SprintDto[]>([]);
  const [isBurndownOpen, setIsBurndownOpen] = useState(false);
  const [burndown, setBurndown] = useState<BurndownResponse | null>(null);
  const [isLoadingBurndown, setIsLoadingBurndown] = useState(false);

  const loadBoardData = React.useCallback(async (silent = false) => {
    try {
      if (!silent) setIsLoading(true);
      const projDto = await projectService.getProjectDetailByKey(resolvedParams.projectId);
      setProject(projDto);

      const issuesDto = await issueService.getIssuesByProject(projDto.id);
      const mapped = issuesDto.map((iss): KanbanIssue => ({
        id: iss.id,
        key: iss.issueKey,
        title: iss.title,
        type: iss.issueType,
        priority: iss.priority,
        status: iss.status,
        points: iss.storyPoints || 0,
        sprintId: iss.sprintId,
        assignee: {
          name: iss.assigneeName || tr('common.unassigned'),
          avatar: iss.assigneeAvatar || '',
        },
      }));
      setIssues(mapped);

      if (projDto.methodology === 'SCRUM') {
        // Load real sprint data from backend
        try {
          const sprints = await projectService.getSprints(projDto.id);
          setAllSprints(sprints);
          const running = sprints.find((s) => s.status === 'ACTIVE') || null;
          const current = running || sprints[sprints.length - 1] || null;
          // Scrum board shows only the running sprint; without one, show everything not yet done
          setIssues(running
            ? mapped.filter((i: KanbanIssue) => i.sprintId === running.id)
            : mapped.filter((i: KanbanIssue) => i.status !== 'DONE'));
          setActiveSprint(current);
          if (current) {
            setSprint({
              name: current.name,
              goal: current.goal || tr('projects.noSprintGoalSet'),
              startDate: current.startDate ? new Date(current.startDate).toLocaleDateString('vi-VN') : '-',
              endDate: current.endDate ? new Date(current.endDate).toLocaleDateString('vi-VN') : tr('projects.undefined'),
              status: current.status,
            });
          }
        } catch (e) {
          console.error('Không thể tải dữ liệu Sprint', e);
        }
      } else {
        setActiveSprint(null);
        setSprint({
          name: 'Continuous Delivery (Kanban)',
          goal: tr('projects.continuousFeatureDevelopmentAnd'),
          startDate: projDto.startDate,
          endDate: tr('projects.unlimited'),
          status: 'ACTIVE',
        });
      }
    } catch (err) {
      console.error('Không thể tải bảng Kanban', err);
    } finally {
      setIsLoading(false);
    }
  }, [resolvedParams.projectId]);

  useAsyncEffect(() => {
    loadBoardData();
  }, [loadBoardData]);

  // Live updates: another user moved/edited an issue or started/completed a sprint
  const reloadTimer = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  useRealtimeEvent(['ISSUE_CHANGED', 'SPRINT_CHANGED'], (ev) => {
    if (project && ev.projectId && ev.projectId !== project.id) return;
    if (reloadTimer.current) clearTimeout(reloadTimer.current);
    reloadTimer.current = setTimeout(() => {
      if (!draggedIssueId) void loadBoardData(true);
    }, 400);
  });
  // Public demo has no WebSocket: poll every 30s and refetch when the tab regains focus instead
  const { locked } = useDemoLockdown();
  const draggedRef = React.useRef(draggedIssueId);
  React.useEffect(() => {
    draggedRef.current = draggedIssueId;
  }, [draggedIssueId]);
  React.useEffect(() => {
    if (!locked) return;
    const refresh = () => {
      if (!draggedRef.current && document.visibilityState === 'visible') void loadBoardData(true);
    };
    const interval = setInterval(refresh, 30_000);
    document.addEventListener('visibilitychange', refresh);
    window.addEventListener('focus', refresh);
    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', refresh);
      window.removeEventListener('focus', refresh);
    };
  }, [locked, loadBoardData]);
  React.useEffect(() => () => {
    if (reloadTimer.current) clearTimeout(reloadTimer.current);
  }, []);

  const moveStatus = async (id: string, nextStatus: KanbanIssue['status']) => {
    try {
      const updated = await issueService.updateIssueStatus(id, nextStatus);
      toast.success(t('projects.movedToColumn', { issueKey: updated.issueKey, n2: statusColumnTitle(nextStatus) }));
      loadBoardData();
    } catch (err) {
      console.error('Lỗi di chuyển thẻ', err);
    }
  };

  const handleOpenBurndown = async () => {
    if (!activeSprint) {
      toast.error(t('projects.theProjectHasNo'));
      return;
    }
    setIsBurndownOpen(true);
    try {
      setIsLoadingBurndown(true);
      const data = await projectService.getBurndown(activeSprint.id);
      setBurndown(data);
    } catch (err) {
      console.error('Không thể tải biểu đồ Burndown', err);
    } finally {
      setIsLoadingBurndown(false);
    }
  };

  const handleOpenDetail = async (issueId: string) => {
    try {
      const detail = await issueService.getIssueDetail(issueId);
      setSelectedIssue(detail);
      setIsDetailOpen(true);
    } catch (err) {
      console.error('Không thể tải chi tiết công việc', err);
    }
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
          <Button variant="outline" className="rounded-xl border-zinc-200 text-xs dark:border-zinc-800 dark:bg-zinc-950">
            {t('projects.burndownChart')}
          </Button>
          
          <CreateIssueDialog project={project} onCreated={loadBoardData} />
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
              <SprintActions projectId={project.id} sprints={allSprints} onChanged={loadBoardData} />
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

      <BurndownDialog open={isBurndownOpen} onOpenChange={setIsBurndownOpen} burndown={burndown} isLoading={isLoadingBurndown} />

      {/* Kanban Board Grid */}
      <div data-testid="kanban-board" className="-mx-4 flex snap-x snap-mandatory items-start gap-4 overflow-x-auto px-4 pb-2 md:mx-0 md:grid md:grid-cols-4 md:gap-5 md:overflow-visible md:px-0 md:pb-0">
        <KanbanColumn status="TODO" dotColor="bg-zinc-400" issues={issues} onMove={moveStatus} onOpen={handleOpenDetail} draggedIssueId={draggedIssueId} onDragChange={setDraggedIssueId} />
        <KanbanColumn status="IN_PROGRESS" dotColor="bg-sky-500" issues={issues} onMove={moveStatus} onOpen={handleOpenDetail} draggedIssueId={draggedIssueId} onDragChange={setDraggedIssueId} />
        <KanbanColumn status="IN_REVIEW" dotColor="bg-amber-500" issues={issues} onMove={moveStatus} onOpen={handleOpenDetail} draggedIssueId={draggedIssueId} onDragChange={setDraggedIssueId} />
        <KanbanColumn status="DONE" dotColor="bg-emerald-500" issues={issues} onMove={moveStatus} onOpen={handleOpenDetail} draggedIssueId={draggedIssueId} onDragChange={setDraggedIssueId} />
      </div>

      <IssueDetailDialog
        open={isDetailOpen}
        onOpenChange={setIsDetailOpen}
        selectedIssue={selectedIssue}
        onIssueChange={setSelectedIssue}
        issues={issues}
        onMove={moveStatus}
      />
    </div>
  );
}
