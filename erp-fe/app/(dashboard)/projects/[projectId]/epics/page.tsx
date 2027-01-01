'use client';

import React, { use, useState } from 'react';
import Link from 'next/link';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Loader2, Pencil, Plus, Trash2, X } from 'lucide-react';
import { toast } from 'sonner';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAuth } from '@/hooks/use-auth';
import { EpicProgressBar } from '@/features/epics/epic-progress-bar';
import { EPIC_COLOURS, issueProgress, pointsProgress, safeColour } from '@/features/epics/epic-utils';
import { useI18n } from '@/lib/i18n';
import { queryKeys } from '@/lib/query-keys';
import { epicService, type EpicDto, type EpicStatus } from '@/services/epic';
import { issueService, type IssueDto } from '@/services/issue';
import { projectService } from '@/services/project';

const selectCls = 'h-9 rounded-md border bg-transparent px-2 text-sm';
const STATUSES: EpicStatus[] = ['OPEN', 'IN_PROGRESS', 'DONE'];

function ColourPicker({ value, onChange }: { value: string; onChange: (c: string) => void }) {
  const { t } = useI18n();
  return (
    <div className="flex gap-1.5" role="radiogroup" aria-label={t('epics.colour')}>
      {EPIC_COLOURS.map((c) => (
        <button
          key={c}
          type="button"
          role="radio"
          aria-checked={value.toUpperCase() === c}
          aria-label={c}
          onClick={() => onChange(c)}
          className={`h-6 w-6 rounded-full border-2 ${value.toUpperCase() === c ? 'border-zinc-900 dark:border-white' : 'border-transparent'}`}
          style={{ backgroundColor: c }}
        />
      ))}
    </div>
  );
}

function EpicCard({
  epic,
  issues,
  canManage,
  onChanged,
}: {
  epic: EpicDto;
  issues: IssueDto[];
  canManage: boolean;
  onChanged: () => void;
}) {
  const { t } = useI18n();
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({ name: epic.name, colour: epic.colour, status: epic.status });
  const [pick, setPick] = useState('');
  const members = issues.filter((i) => i.epicId === epic.id);
  const candidates = issues.filter((i) => i.epicId !== epic.id);

  const run = async (fn: () => Promise<unknown>, ok?: string) => {
    try {
      await fn();
      if (ok) toast.success(ok);
      onChanged();
    } catch {
      /* apiFetch toasts */
    }
  };

  const save = (e: React.FormEvent) => {
    e.preventDefault();
    void run(async () => {
      await epicService.update(epic.id, { name: form.name.trim(), colour: form.colour, status: form.status });
      setEditing(false);
    }, t('epics.updated', { epicKey: epic.epicKey }));
  };

  return (
    <Card data-testid="epic-card">
      <CardHeader className="flex flex-row items-start justify-between space-y-0">
        <div className="space-y-1">
          <CardTitle className="flex items-center gap-2 text-lg">
            <span className="h-3 w-3 rounded-full" style={{ backgroundColor: safeColour(epic.colour) }} aria-hidden />
            <span className="font-mono text-xs text-zinc-500">{epic.epicKey}</span>
            {epic.name}
            <Badge variant={epic.status === 'DONE' ? 'default' : 'outline'}>{t(`epics.status.${epic.status}`)}</Badge>
          </CardTitle>
          {epic.description && <p className="text-sm text-zinc-600 dark:text-zinc-300">{epic.description}</p>}
        </div>
        {canManage && (
          <div className="flex gap-1">
            <Button variant="ghost" size="icon" aria-label={t('epics.edit', { epicKey: epic.epicKey })} onClick={() => setEditing((v) => !v)}>
              <Pencil className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              aria-label={t('epics.delete', { epicKey: epic.epicKey })}
              onClick={() => {
                if (!window.confirm(t('epics.confirmDelete', { epicKey: epic.epicKey, name: epic.name }))) return;
                void run(() => epicService.remove(epic.id), t('epics.deleted', { epicKey: epic.epicKey }));
              }}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        )}
      </CardHeader>
      <CardContent className="space-y-3">
        {editing && (
          <form onSubmit={save} className="flex flex-wrap items-end gap-3 rounded-md border p-3">
            <div className="grid flex-1 min-w-48 gap-1.5">
              <Label htmlFor={`ep-name-${epic.id}`}>{t('epics.name')}</Label>
              <Input id={`ep-name-${epic.id}`} required maxLength={150} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor={`ep-status-${epic.id}`}>{t('common.status')}</Label>
              <select id={`ep-status-${epic.id}`} className={selectCls} value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as EpicStatus })}>
                {STATUSES.map((s) => <option key={s} value={s}>{t(`epics.status.${s}`)}</option>)}
              </select>
            </div>
            <ColourPicker value={form.colour} onChange={(colour) => setForm({ ...form, colour })} />
            <Button type="submit" disabled={!form.name.trim()}>{t('common.save')}</Button>
          </form>
        )}
        <div className="space-y-2">
          <div>
            <div className="mb-1 flex justify-between text-xs text-zinc-500">
              <span>{t('epics.issuesProgress', { done: epic.doneIssueCount, total: epic.issueCount })}</span>
              <span>{issueProgress(epic)}%</span>
            </div>
            <EpicProgressBar done={epic.doneIssueCount} total={epic.issueCount} colour={epic.colour}
              label={t('epics.progressLabel', { epicKey: epic.epicKey, pct: issueProgress(epic) })} />
          </div>
          <div>
            <div className="mb-1 flex justify-between text-xs text-zinc-500">
              <span>{t('epics.pointsProgress', { done: epic.doneStoryPoints, total: epic.storyPoints })}</span>
              <span>{pointsProgress(epic)}%</span>
            </div>
            <EpicProgressBar done={epic.doneStoryPoints} total={epic.storyPoints} colour={epic.colour}
              label={t('epics.pointsProgress', { done: epic.doneStoryPoints, total: epic.storyPoints })} />
          </div>
        </div>
        <ul className="divide-y text-sm">
          {members.map((i) => (
            <li key={i.id} className="flex items-center gap-3 py-1.5">
              <span className="w-20 font-mono text-xs text-zinc-500">{i.issueKey}</span>
              <span className="flex-1 truncate">{i.title}</span>
              <span className="text-[10px] text-zinc-500">{i.storyPoints ?? '–'}</span>
              <span className={`text-xs ${i.status === 'DONE' ? 'text-emerald-600' : 'text-zinc-500'}`}>{i.status}</span>
              {canManage && (
                <Button variant="ghost" size="icon" className="h-6 w-6" aria-label={t('epics.removeIssue', { issueKey: i.issueKey })}
                  onClick={() => run(() => epicService.unassignIssue(epic.id, i.id))}>
                  <X className="h-3.5 w-3.5" />
                </Button>
              )}
            </li>
          ))}
          {members.length === 0 && <li className="py-2 text-zinc-500">{t('epics.noIssues')}</li>}
        </ul>
        {canManage && (
          <div className="flex gap-2">
            <select aria-label={t('epics.selectIssue')} className={`${selectCls} flex-1`} value={pick} onChange={(e) => setPick(e.target.value)}>
              <option value="">{t('epics.addIssue')}</option>
              {candidates.map((i) => <option key={i.id} value={i.id}>{i.issueKey} · {i.title}</option>)}
            </select>
            <Button variant="outline" disabled={!pick}
              onClick={() => run(async () => { await epicService.assignIssues(epic.id, [pick]); setPick(''); })}>
              <Plus className="h-4 w-4" /> {t('common.add')}
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export default function EpicsPage({ params }: { params: Promise<{ projectId: string }> }) {
  const { t } = useI18n();
  const { projectId: projectKey } = use(params);
  const { hasPermission } = useAuth();
  const canManage = hasPermission('EPIC_MANAGE');
  const queryClient = useQueryClient();

  const [form, setForm] = useState<{ name: string; colour: string }>({ name: '', colour: EPIC_COLOURS[0] });

  const { data, isPending } = useQuery({
    queryKey: queryKeys.projects.epics(projectKey),
    queryFn: async () => {
      const project = await projectService.getProjectDetailByKey(projectKey);
      const [epics, issues] = await Promise.all([epicService.list(project.id), issueService.getIssuesByProject(project.id)]);
      return { project, epics, issues };
    },
  });
  const reload = () => queryClient.invalidateQueries({ queryKey: ['projects'] });

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!data || !form.name.trim()) return;
    try {
      const created = await epicService.create(data.project.id, { name: form.name.trim(), colour: form.colour });
      setForm({ name: '', colour: EPIC_COLOURS[0] });
      toast.success(t('epics.created', { epicKey: created.epicKey }));
      void reload();
    } catch {
      /* toasted */
    }
  };

  if (isPending) return <div className="flex justify-center py-20"><Loader2 className="h-6 w-6 animate-spin" /></div>;
  if (!data) return null;
  const { project, epics, issues } = data;

  return (
    <div className="max-w-4xl space-y-6 p-6">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold">{t('epics.title')} · {project.projectKey}</h1>
          <p className="text-sm text-zinc-500">{t('epics.subtitle')}</p>
        </div>
        <div className="flex gap-2">
          <Link href={`/projects/${projectKey}/board`}><Button variant="outline" size="sm">Board</Button></Link>
          <Link href={`/projects/${projectKey}/backlog`}><Button variant="outline" size="sm">Backlog</Button></Link>
        </div>
      </div>
      {canManage && (
        <Card>
          <CardContent className="pt-6">
            <form onSubmit={create} className="flex flex-wrap items-end gap-3">
              <div className="grid min-w-48 flex-1 gap-1.5">
                <Label htmlFor="epic-name">{t('epics.name')}</Label>
                <Input id="epic-name" required maxLength={150} placeholder={t('epics.namePlaceholder')} value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </div>
              <ColourPicker value={form.colour} onChange={(colour) => setForm({ ...form, colour })} />
              <Button type="submit" disabled={!form.name.trim()}><Plus className="h-4 w-4" /> {t('epics.create')}</Button>
            </form>
          </CardContent>
        </Card>
      )}
      {epics.length === 0 && <p className="py-10 text-center text-sm text-zinc-500">{t('epics.noEpics')}</p>}
      {epics.map((e) => (
        <EpicCard key={e.id} epic={e} issues={issues} canManage={canManage} onChanged={reload} />
      ))}
    </div>
  );
}
