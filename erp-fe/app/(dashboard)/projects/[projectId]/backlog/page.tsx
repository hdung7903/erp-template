'use client';

import { queryKeys } from '@/lib/query-keys';
import React, { use, useMemo, useState } from 'react';
import { useLoader } from '@/hooks/use-loader';
import Link from 'next/link';
import { AlertTriangle, ArrowDown, ArrowUp, BarChart3, Inbox, KanbanSquare, Loader2, Pencil, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { SprintActions } from '@/features/projects/sprint-actions';
import { SprintReportDialog } from '@/features/projects/sprint-report-dialog';
import { DeleteSprintDialog, EditSprintDialog } from '@/features/projects/sprint-manage-dialogs';
import { sprintCapacity } from '@/lib/sprint-capacity';
import { EditIssueDialog } from '@/features/projects/edit-issue-dialog';
import { EpicChip } from '@/features/epics/epic-chip';
import { EpicPanel } from '@/features/epics/epic-panel';
import { filterByEpic } from '@/features/epics/epic-utils';
import { epicService } from '@/services/epic';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { PermissionGate } from '@/components/shared/permission-gate';
import { useAuth } from '@/hooks/use-auth';
import { label, STATUS_LABEL } from '@/lib/labels';
import { issueService, type IssueDto } from '@/services/issue';
import { projectService, type ProjectDto, type SprintDto } from '@/services/project';
import { useI18n } from '@/lib/i18n';
import { lazyLabels } from '@/lib/i18n/runtime';

const BACKLOG = '__backlog__';

const TYPE_STYLE: Record<IssueDto['issueType'], string> = {
  EPIC: 'bg-violet-100 text-violet-700 dark:bg-violet-950/40 dark:text-violet-300',
  STORY: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300',
  TASK: 'bg-sky-100 text-sky-700 dark:bg-sky-950/40 dark:text-sky-300',
  BUG: 'bg-rose-100 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300',
};

const PRIORITY_LABEL = lazyLabels<IssueDto['priority']>({
  LOW: 'label.priority.LOW',
  MEDIUM: 'label.priority.MEDIUM',
  HIGH: 'label.priority.HIGH',
  CRITICAL: 'label.priority.CRITICAL',
});

interface IssueRowProps {
  issue: IssueDto;
  targets: SprintDto[];
  canEdit: boolean;
  onMove: (issue: IssueDto, target: string) => void;
  onEdit: (issue: IssueDto) => void;
  onDelete: (issue: IssueDto) => void;
  onRank?: (direction: 'up' | 'down') => void;
  isFirst?: boolean;
  isLast?: boolean;
}

function IssueRow({ issue, targets, canEdit, onMove, onEdit, onDelete, onRank, isFirst, isLast }: IssueRowProps) {
  const { t } = useI18n();
  return (
    <li className="flex items-center gap-3 rounded-xl border border-zinc-100 dark:border-zinc-900/60 bg-white dark:bg-zinc-950 px-3 py-2 text-xs">
      <Badge className={`${TYPE_STYLE[issue.issueType]} border-0 shadow-none font-bold text-[9px] shrink-0`}>
        {issue.issueType}
      </Badge>
      <span className="font-mono font-semibold text-zinc-500 shrink-0">{issue.issueKey}</span>
      {issue.parentKey && (
        <span className="rounded bg-zinc-100 px-1.5 py-0.5 font-mono text-[9px] text-zinc-500 dark:bg-zinc-900 shrink-0" title={t('projects.subTaskOf')}>
          ↳ {issue.parentKey}
        </span>
      )}
      <EpicChip epicKey={issue.epicKey} epicName={issue.epicName} epicColour={issue.epicColour} />
      <span className="flex-1 truncate font-medium text-zinc-800 dark:text-zinc-100" title={issue.title}>
        {issue.title}
      </span>
      <span className="hidden md:inline text-zinc-400 shrink-0">{PRIORITY_LABEL[issue.priority]}</span>
      <span className="inline-flex h-5 min-w-5 px-1.5 items-center justify-center rounded-full bg-zinc-100 dark:bg-zinc-900 font-mono text-[10px] font-bold shrink-0" title={t('projects.storyPoints')}>
        {issue.storyPoints ?? '–'}
      </span>
      <span className="hidden lg:inline w-32 truncate text-zinc-500 shrink-0">{issue.assigneeName}</span>
      <span className="hidden sm:inline w-20 text-right text-[10px] font-semibold text-zinc-400 shrink-0">
        {label(STATUS_LABEL, issue.status)}
      </span>
      {canEdit && (
        <>
          {onRank && (
            <span className="flex shrink-0 flex-col">
              <button type="button" disabled={isFirst} onClick={() => onRank('up')} className="text-zinc-400 hover:text-indigo-500 disabled:opacity-25" aria-label={t('projects.moveUp', { issueKey: issue.issueKey })}>
                <ArrowUp className="h-3 w-3" />
              </button>
              <button type="button" disabled={isLast} onClick={() => onRank('down')} className="text-zinc-400 hover:text-indigo-500 disabled:opacity-25" aria-label={t('projects.moveDown', { issueKey: issue.issueKey })}>
                <ArrowDown className="h-3 w-3" />
              </button>
            </span>
          )}
          <select
            aria-label={t('projects.moveTo', { issueKey: issue.issueKey })}
            value={issue.sprintId ?? BACKLOG}
            onChange={(e) => onMove(issue, e.target.value)}
            className="h-7 rounded-md border border-input bg-transparent px-1.5 text-[11px] dark:bg-zinc-950 shrink-0"
          >
            <option value={BACKLOG}>Backlog</option>
            {targets.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
          <button type="button" onClick={() => onEdit(issue)} className="text-zinc-400 hover:text-indigo-500" aria-label={t('projects.edit', { issueKey: issue.issueKey })}>
            <Pencil className="h-3.5 w-3.5" />
          </button>
          <button type="button" onClick={() => onDelete(issue)} className="text-zinc-400 hover:text-rose-500" aria-label={t('projects.delete', { issueKey: issue.issueKey })}>
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </>
      )}
    </li>
  );
}

export default function BacklogPage({ params }: { params: Promise<{ projectId: string }> }) {
  const { t } = useI18n();
  const { projectId: projectKey } = use(params);
  const { hasPermission } = useAuth();
  const canEdit = hasPermission('ISSUE_CREATE') || hasPermission('PROJECT_EDIT');

  const [editing, setEditing] = useState<IssueDto | null>(null);
  const [editingSprint, setEditingSprint] = useState<SprintDto | null>(null);
  const [deletingSprint, setDeletingSprint] = useState<SprintDto | null>(null);
  const [reportSprintId, setReportSprintId] = useState<string | null>(null);
  const [quickTitle, setQuickTitle] = useState('');
  const [quickType, setQuickType] = useState<'STORY' | 'TASK' | 'BUG'>('STORY');
  const [creating, setCreating] = useState(false);
  const [epicFilter, setEpicFilter] = useState<string | null>(null);

  const queryClient = useQueryClient();
  const { data, loading, reload: reloadBacklog } = useLoader(queryKeys.projects.backlog(projectKey), async () => {
    const proj = await projectService.getProjectDetailByKey(projectKey);
    const [sprintList, issueList] = await Promise.all([
      projectService.getSprints(proj.id),
      issueService.getIssuesByProject(proj.id),
    ]);
    return { project: proj as ProjectDto, sprints: sprintList as SprintDto[], issues: issueList as IssueDto[] };
  });
  const project = data?.project ?? null;
  // Issue edits (epic link, status, points, delete) change the epic progress roll-up too.
  const projectDbId = data?.project.id;
  const load = React.useCallback(async () => {
    await reloadBacklog();
    if (projectDbId) await queryClient.invalidateQueries({ queryKey: queryKeys.projects.epicsById(projectDbId) });
  }, [reloadBacklog, queryClient, projectDbId]);
  const sprints = useMemo(() => data?.sprints ?? [], [data]);
  const allIssues = useMemo(() => data?.issues ?? [], [data]);
  const issues = useMemo(() => filterByEpic(allIssues, epicFilter), [allIssues, epicFilter]);
  const { data: epics = [] } = useQuery({
    queryKey: queryKeys.projects.epicsById(data?.project.id ?? ''),
    queryFn: () => epicService.list(data!.project.id),
    enabled: !!data?.project.id,
  });

  const openSprints = useMemo(() => sprints.filter((s) => s.status !== 'COMPLETED'), [sprints]);
  const completedSprints = useMemo(() => sprints.filter((s) => s.status === 'COMPLETED'), [sprints]);
  const backlogIssues = useMemo(() => issues.filter((i) => !i.sprintId), [issues]);
  const issuesOf = (sprintId: string) => issues.filter((i) => i.sprintId === sprintId);

  const handleMove = async (issue: IssueDto, target: string) => {
    try {
      await issueService.updateIssue(issue.id, target === BACKLOG ? { clearSprint: true } : { sprintId: target });
      toast.success(t('projects.moved', { issueKey: issue.issueKey }));
      await load();
    } catch {
      // handled
    }
  };

  /** Reorders within the list shown: moving up puts the issue before its predecessor, down before the successor's successor. */
  const handleRank = async (list: IssueDto[], index: number, direction: 'up' | 'down') => {
    const issue = list[index];
    const beforeId = direction === 'up' ? list[index - 1]?.id : list[index + 2]?.id;
    try {
      await issueService.rankIssue(issue.id, beforeId);
      await load();
    } catch {
      // handled
    }
  };

  const handleDelete = async (issue: IssueDto) => {
    if (!window.confirm(t('projects.delete2', { issueKey: issue.issueKey, title: issue.title }))) return;
    try {
      await issueService.deleteIssue(issue.id);
      toast.success(t('projects.deleted', { issueKey: issue.issueKey }));
      await load();
    } catch {
      // handled
    }
  };

  const handleQuickCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!project || !quickTitle.trim()) return;
    setCreating(true);
    try {
      const created = await issueService.createIssue({
        projectId: project.id,
        title: quickTitle.trim(),
        issueType: quickType,
        backlog: true,
      });
      toast.success(t('common.createdInBacklog', { issueKey: created.issueKey }));
      setQuickTitle('');
      await load();
    } catch {
      // handled
    } finally {
      setCreating(false);
    }
  };

  const renderList = (list: IssueDto[], emptyText: string) =>
    list.length === 0 ? (
      <p className="text-xs text-zinc-400 py-3 text-center">{emptyText}</p>
    ) : (
      <ul className="space-y-1.5">
        {list.map((issue, index) => (
          <IssueRow
            key={issue.id}
            isFirst={index === 0}
            isLast={index === list.length - 1}
            onRank={(dir) => handleRank(list, index, dir)}
            issue={issue}
            targets={openSprints}
            canEdit={canEdit}
            onMove={handleMove}
            onEdit={setEditing}
            onDelete={handleDelete}
          />
        ))}
      </ul>
    );

  if (loading) {
    return (
      <div className="flex items-center gap-2 text-sm text-zinc-500">
        <Loader2 className="h-4 w-4 animate-spin" /> {t('projects.loadingBacklog')}
      </div>
    );
  }

  if (!project) {
    return <p className="text-sm text-zinc-500">{t('projects.notFound', { key: projectKey })}</p>;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">Backlog & Sprint planning</h1>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            <span className="font-semibold text-zinc-800 dark:text-zinc-200">{project.projectKey}</span> — {project.name} ·{' '}
            {issues.length} issue
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link href={`/projects/${project.projectKey}/board`}>
            <Button variant="outline" className="rounded-xl text-xs font-semibold gap-1.5">
              <KanbanSquare className="h-3.5 w-3.5" /> Kanban board
            </Button>
          </Link>
          {project.methodology === 'SCRUM' && (
            <SprintActions projectId={project.id} sprints={sprints} onChanged={load} />
          )}
        </div>
      </div>

      {project.methodology === 'SCRUM' &&
        openSprints.map((sprint) => {
          const list = issuesOf(sprint.id);
          const points = list.reduce((sum, i) => sum + (i.storyPoints ?? 0), 0);
          // Capacity counts the whole sprint, not just issues matching the epic filter.
          const cap = sprintCapacity(allIssues, sprint.id, sprint.capacityPoints);
          return (
            <Card key={sprint.id} className="dark:border-zinc-800 dark:bg-zinc-950/40">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm flex flex-wrap items-center gap-2">
                  {sprint.name}
                  <Badge
                    className={`border-0 shadow-none text-[9px] font-bold ${
                      sprint.status === 'ACTIVE'
                        ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300'
                        : 'bg-zinc-100 text-zinc-600 dark:bg-zinc-900 dark:text-zinc-300'
                    }`}
                  >
                    {sprint.status === 'ACTIVE' ? t('projects.active') : t('projects.planned')}
                  </Badge>
                  <span className="text-xxs font-normal text-zinc-400">
                    {list.length} issue · {points} points
                    {sprint.goal ? ` · ${sprint.goal}` : ''}
                  </span>
                  {cap.capacity != null && (
                    <span
                      className={`inline-flex items-center gap-1 text-xxs font-semibold ${cap.over ? 'text-rose-600 dark:text-rose-400' : 'text-zinc-500'}`}
                      data-testid={`capacity-${sprint.id}`}
                    >
                      {cap.over && <AlertTriangle className="h-3 w-3" aria-hidden="true" />}
                      {t('projects.capacityUsage', { committed: cap.committed, capacity: cap.capacity })}
                      {cap.over && ` · ${t('projects.overCapacity', { n: cap.overBy })}`}
                    </span>
                  )}
                  <span className="ml-auto flex items-center gap-1">
                    {sprint.status === 'ACTIVE' && (
                      <Button type="button" variant="ghost" size="sm" className="h-7 gap-1 text-xs" onClick={() => setReportSprintId(sprint.id)}>
                        <BarChart3 className="h-3.5 w-3.5" /> {t('projects.sprintReport')}
                      </Button>
                    )}
                    <PermissionGate allowedPermissions={['SPRINT_CREATE']}>
                      <button type="button" onClick={() => setEditingSprint(sprint)} className="text-zinc-400 hover:text-indigo-500" aria-label={t('projects.editSprintName', { name: sprint.name })}>
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      {sprint.status === 'PLANNING' && (
                        <button type="button" onClick={() => setDeletingSprint(sprint)} className="text-zinc-400 hover:text-rose-500" aria-label={t('projects.deleteSprintName', { name: sprint.name })}>
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </PermissionGate>
                  </span>
                </CardTitle>
              </CardHeader>
              <CardContent>{renderList(list, t('projects.emptySprintMoveIssues'))}</CardContent>
            </Card>
          );
        })}

      {project.methodology === 'SCRUM' && completedSprints.length > 0 && (
        <Card className="dark:border-zinc-800 dark:bg-zinc-950/40">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm">{t('projects.completedSprints')}</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-1.5">
              {completedSprints.map((s) => (
                <li key={s.id} className="flex items-center gap-3 text-xs">
                  <span className="font-semibold text-zinc-800 dark:text-zinc-100">{s.name}</span>
                  {/* Unfinished issues leave a sprint on completion, so live totalPoints would always equal completedPoints. */}
                  <span className="text-zinc-400">{s.completedPoints}/{s.committedPoints ?? s.totalPoints} {t('projects.reportPointsShort')}</span>
                  <Button type="button" variant="ghost" size="sm" className="ml-auto h-7 gap-1 text-xs" onClick={() => setReportSprintId(s.id)}>
                    <BarChart3 className="h-3.5 w-3.5" /> {t('projects.sprintReport')}
                  </Button>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}

      <EpicPanel projectKey={project.projectKey} epics={epics} filter={epicFilter} onFilter={setEpicFilter} />

      <Card className="dark:border-zinc-800 dark:bg-zinc-950/40">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm flex items-center gap-2">
            <Inbox className="h-4 w-4 text-zinc-400" /> Product Backlog
            <span className="text-xxs font-normal text-zinc-400">{backlogIssues.length} issue</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <PermissionGate allowedPermissions={['ISSUE_CREATE']}>
            <form onSubmit={handleQuickCreate} className="flex flex-wrap gap-2">
              <select
                aria-label={t('common.issueType')}
                value={quickType}
                onChange={(e) => setQuickType(e.target.value as 'STORY' | 'TASK' | 'BUG')}
                className="h-9 rounded-md border border-input bg-transparent px-2 text-xs dark:bg-zinc-950"
              >
                <option value="STORY">Story</option>
                <option value="TASK">Task</option>
                <option value="BUG">Bug</option>
              </select>
              <Input
                value={quickTitle}
                onChange={(e) => setQuickTitle(e.target.value)}
                placeholder={t('projects.newIssueTitleFor')}
                maxLength={255}
                className="flex-1 min-w-48 h-9 text-xs"
              />
              <Button type="submit" disabled={creating || !quickTitle.trim()} className="h-9 gap-1.5 text-xs">
                {creating ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Plus className="h-3.5 w-3.5" />} {t('common.add')}
              </Button>
            </form>
          </PermissionGate>
          {renderList(backlogIssues, t('projects.backlogIsEmpty'))}
        </CardContent>
      </Card>

      <EditSprintDialog sprint={editingSprint} onClose={() => setEditingSprint(null)} onChanged={load} />
      <DeleteSprintDialog sprint={deletingSprint} onClose={() => setDeletingSprint(null)} onChanged={load} />
      <SprintReportDialog sprintId={reportSprintId} onClose={() => setReportSprintId(null)} />
      <EditIssueDialog
        issue={editing}
        members={project.members ?? []}
        onClose={() => setEditing(null)}
        onSaved={load}
      />
    </div>
  );
}
