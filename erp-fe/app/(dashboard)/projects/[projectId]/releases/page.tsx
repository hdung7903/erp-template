'use client';

import { queryKeys } from '@/lib/query-keys';
import React, { use, useState } from 'react';
import { useLoader } from '@/hooks/use-loader';
import Link from 'next/link';
import { format } from 'date-fns';
import { ClipboardCopy, FileText, Loader2, PackageCheck, Plus, Trash2, X } from 'lucide-react';
import { toast } from 'sonner';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAuth } from '@/hooks/use-auth';
import { issueService, type IssueDto } from '@/services/issue';
import { projectService, type ProjectDto } from '@/services/project';
import { releaseService, type ReleaseDto } from '@/services/release';
import { useI18n } from '@/lib/i18n';

const selectCls = 'h-9 rounded-md border bg-transparent px-2 text-sm';

function ReleaseCard({
  release,
  issues,
  canManage,
  onChanged,
}: {
  release: ReleaseDto;
  issues: IssueDto[];
  canManage: boolean;
  onChanged: () => void;
}) {
  const { t } = useI18n();
  const [notes, setNotes] = useState<string | null>(null);
  const [pick, setPick] = useState('');
  const planned = release.status === 'PLANNED';
  const inRelease = new Set(release.issues.map((i) => i.id));
  const candidates = issues.filter((i) => !inRelease.has(i.id));
  const pct = release.issueCount ? Math.round((release.doneCount / release.issueCount) * 100) : 0;

  const run = async (fn: () => Promise<unknown>, ok?: string) => {
    try {
      await fn();
      if (ok) toast.success(ok);
      setNotes(null);
      onChanged();
    } catch {
      /* apiFetch toasts */
    }
  };

  const toggleNotes = async () => {
    if (notes !== null) return setNotes(null);
    setNotes(await releaseService.notes(release.id));
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between space-y-0">
        <div className="space-y-1">
          <CardTitle className="flex items-center gap-2 text-lg">
            v{release.version}
            <Badge variant={planned ? 'outline' : 'default'}>{planned ? t('projects.planned2') : t('projects.released')}</Badge>
          </CardTitle>
          <CardDescription>
            {release.name}
            {release.releaseDate && ` · ${format(new Date(`${release.releaseDate}T00:00:00`), 'dd/MM/yyyy')}`}
          </CardDescription>
          {release.description && <p className="text-sm text-zinc-600 dark:text-zinc-300">{release.description}</p>}
        </div>
        <div className="flex gap-1">
          <Button variant="outline" size="sm" onClick={toggleNotes}>
            <FileText className="h-4 w-4" /> Release notes
          </Button>
          {canManage && planned && (
            <>
              <Button size="sm" onClick={() => run(() => releaseService.publish(release.id), t('projects.released'))}>
                <PackageCheck className="h-4 w-4" /> {t('projects.release')}
              </Button>
              <Button variant="ghost" size="icon" aria-label={t('projects.deleteRelease')}
                onClick={() => run(() => releaseService.remove(release.id))}>
                <Trash2 className="h-4 w-4" />
              </Button>
            </>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        <div>
          <div className="flex justify-between text-xs text-zinc-500 mb-1">
            <span>{t('projects.issuesCompleted', { done: release.doneCount, total: release.issueCount })}</span><span>{pct}%</span>
          </div>
          <div className="h-2 rounded-full bg-zinc-100 dark:bg-zinc-900 overflow-hidden">
            <div className="h-full bg-emerald-500" style={{ width: `${pct}%` }} />
          </div>
        </div>
        <ul className="divide-y text-sm">
          {release.issues.map((i) => (
            <li key={i.id} className="flex items-center gap-3 py-1.5">
              <span className="font-mono text-xs text-zinc-500 w-20">{i.issueKey}</span>
              <span className="flex-1">{i.title}</span>
              <Badge variant="outline" className="text-[10px]">{i.issueType}</Badge>
              <span className={`text-xs ${i.status === 'DONE' ? 'text-emerald-600' : 'text-zinc-500'}`}>{i.status}</span>
              {canManage && planned && (
                <Button variant="ghost" size="icon" className="h-6 w-6" aria-label={t('projects.remove2', { issueKey: i.issueKey })}
                  onClick={() => run(() => releaseService.removeIssue(release.id, i.id))}>
                  <X className="h-3.5 w-3.5" />
                </Button>
              )}
            </li>
          ))}
          {release.issues.length === 0 && <li className="py-2 text-zinc-500">{t('projects.noIssuesYet')}</li>}
        </ul>
        {canManage && planned && (
          <div className="flex gap-2">
            <select aria-label={t('projects.selectIssue')} className={`${selectCls} flex-1`} value={pick} onChange={(e) => setPick(e.target.value)}>
              <option value="">{t('projects.addIssueToRelease')}</option>
              {candidates.map((i) => <option key={i.id} value={i.id}>{i.issueKey} · {i.title}</option>)}
            </select>
            <Button variant="outline" disabled={!pick}
              onClick={() => run(async () => { await releaseService.addIssues(release.id, [pick]); setPick(''); })}>
              <Plus className="h-4 w-4" /> {t('common.add')}
            </Button>
          </div>
        )}
        {notes !== null && (
          <div className="rounded-md border bg-zinc-50 dark:bg-zinc-900 p-3">
            <div className="flex justify-end">
              <Button variant="ghost" size="sm"
                onClick={() => navigator.clipboard.writeText(notes).then(() => toast.success(t('projects.copied')))}>
                <ClipboardCopy className="h-4 w-4" /> {t('projects.copyMarkdown')}
              </Button>
            </div>
            <pre className="whitespace-pre-wrap text-sm font-sans">{notes}</pre>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export default function ReleasesPage({ params }: { params: Promise<{ projectId: string }> }) {
  const { t } = useI18n();
  const { projectId: projectKey } = use(params);
  const { hasPermission } = useAuth();
  const canManage = hasPermission('RELEASE_MANAGE');

  const [form, setForm] = useState({ version: '', name: '' });

  const { data, loading, reload } = useLoader(queryKeys.projects.releases(projectKey), async () => {
    const proj = await projectService.getProjectDetailByKey(projectKey);
    const [rel, iss] = await Promise.all([releaseService.list(proj.id), issueService.getIssuesByProject(proj.id)]);
    return { project: proj as ProjectDto, releases: rel as ReleaseDto[], issues: iss as IssueDto[] };
  });
  const project = data?.project ?? null;
  const releases = data?.releases ?? [];
  const issues = data?.issues ?? [];
  const load = reload;

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!project) return;
    try {
      await releaseService.create(project.id, { version: form.version.trim(), name: form.name || undefined });
      setForm({ version: '', name: '' });
      toast.success(t('projects.releaseCreated'));
      void load();
    } catch {
      /* toasted */
    }
  };

  if (loading) return <div className="flex justify-center py-20"><Loader2 className="h-6 w-6 animate-spin" /></div>;

  return (
    <div className="p-6 space-y-6 max-w-4xl">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold">Releases · {project?.projectKey}</h1>
          <p className="text-sm text-zinc-500">{t('projects.groupIssuesIntoVersions')}</p>
        </div>
        <div className="flex gap-2">
          <Link href={`/projects/${projectKey}/board`}><Button variant="outline" size="sm">Board</Button></Link>
          <Link href={`/projects/${projectKey}/backlog`}><Button variant="outline" size="sm">Backlog</Button></Link>
        </div>
      </div>
      {canManage && (
        <Card>
          <CardContent className="pt-6">
            <form onSubmit={create} className="flex flex-wrap gap-3 items-end">
              <div className="grid gap-1.5">
                <Label htmlFor="rel-version">{t('statusPage.version')}</Label>
                <Input id="rel-version" required placeholder="1.2.0" value={form.version}
                  onChange={(e) => setForm({ ...form, version: e.target.value })} />
              </div>
              <div className="grid gap-1.5 flex-1 min-w-48">
                <Label htmlFor="rel-name">{t('projects.nameOptional')}</Label>
                <Input id="rel-name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </div>
              <Button type="submit"><Plus className="h-4 w-4" /> {t('projects.createRelease')}</Button>
            </form>
          </CardContent>
        </Card>
      )}
      {releases.length === 0 && <p className="text-center text-sm text-zinc-500 py-10">{t('projects.noReleasesYet')}</p>}
      {releases.map((r) => (
        <ReleaseCard key={r.id} release={r} issues={issues} canManage={canManage} onChanged={load} />
      ))}
    </div>
  );
}
