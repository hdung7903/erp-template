'use client';

import { useAsyncEffect } from '@/hooks/use-async-effect';
import React, { use, useCallback, useEffect, useState } from 'react';
import { Loader2, Trash2, UserPlus } from 'lucide-react';
import { toast } from 'sonner';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { label, PROJECT_ROLE_LABEL } from '@/lib/labels';
import { useAuth } from '@/hooks/use-auth';
import {
  projectService,
  type ProjectDto,
  type ProjectMemberDto,
  type ProjectRole,
} from '@/services/project';
import { useI18n } from '@/lib/i18n';

const ROLES: ProjectRole[] = ['PRODUCT_OWNER', 'SCRUM_MASTER', 'DEVELOPER', 'QA', 'DESIGNER', 'BA'];

export default function ProjectMembersPage({ params }: { params: Promise<{ projectId: string }> }) {
  const { t } = useI18n();
  const { projectId: projectKey } = use(params);
  const { hasPermission } = useAuth();
  const canEdit = hasPermission('PROJECT_EDIT');

  const [project, setProject] = useState<ProjectDto | null>(null);
  const [users, setUsers] = useState<ProjectMemberDto[]>([]);
  const [userId, setUserId] = useState('');
  const [role, setRole] = useState<ProjectRole>('DEVELOPER');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      setProject(await projectService.getProjectDetailByKey(projectKey));
    } catch {
      // toast shown by apiFetch
    } finally {
      setLoading(false);
    }
  }, [projectKey]);

  useAsyncEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (canEdit) projectService.getAssignableUsers().then(setUsers).catch(() => {});
  }, [canEdit]);

  const memberIds = new Set((project?.members ?? []).map((m) => m.userId));
  const candidates = users.filter((u) => !memberIds.has(u.userId));

  const add = async () => {
    if (!project || !userId) return;
    setBusy(true);
    try {
      setProject(await projectService.addMember(project.id, userId, role));
      setUserId('');
      toast.success(t('projects.memberAdded'));
    } catch {
      // handled
    } finally {
      setBusy(false);
    }
  };

  const changeRole = async (m: ProjectMemberDto, next: ProjectRole) => {
    if (!project) return;
    try {
      setProject(await projectService.addMember(project.id, m.userId, next));
    } catch {
      // handled
    }
  };

  const remove = async (m: ProjectMemberDto) => {
    if (!project || !window.confirm(t('projects.removeFromTheProject', { fullName: m.fullName }))) return;
    try {
      setProject(await projectService.removeMember(project.id, m.userId));
      toast.success(t('projects.memberRemoved'));
    } catch {
      // handled
    }
  };

  if (loading) {
    return (
      <div className="flex items-center gap-2 text-sm text-zinc-500">
        <Loader2 className="h-4 w-4 animate-spin" /> {t('common.loading')}
      </div>
    );
  }
  if (!project) return <p className="text-sm text-zinc-500">{t('projects.notFound', { key: projectKey })}</p>;

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">{t('projects.projectMembers')}</h1>
        <p className="text-xs text-zinc-500">
          <span className="font-semibold">{project.projectKey}</span> — {project.name}. {t('projects.membersOnlyNote')}
        </p>
      </div>

      {canEdit && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm">
              <UserPlus className="h-4 w-4" /> {t('projects.addMember')}
            </CardTitle>
            <CardDescription>{t('projects.addOrChangeA')}</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            <NativeSelect value={userId} onChange={(e) => setUserId(e.target.value)} aria-label={t('role.HR_MANAGER')} className="min-w-56">
              <NativeSelectOption value="">{t('projects.selectEmployee')}</NativeSelectOption>
              {candidates.map((u) => (
                <NativeSelectOption key={u.userId} value={u.userId}>
                  {u.fullName} ({u.email})
                </NativeSelectOption>
              ))}
            </NativeSelect>
            <NativeSelect value={role} onChange={(e) => setRole(e.target.value as ProjectRole)} aria-label={t('common.role')}>
              {ROLES.map((r) => (
                <NativeSelectOption key={r} value={r}>{label(PROJECT_ROLE_LABEL, r)}</NativeSelectOption>
              ))}
            </NativeSelect>
            <Button disabled={!userId || busy} onClick={add}>
              {busy && <Loader2 className="mr-1 h-4 w-4 animate-spin" />} {t('common.add')}
            </Button>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardContent className="pt-6">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t('projects.fullName')}</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>{t('common.role')}</TableHead>
                <TableHead className="w-12" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {(project.members ?? []).map((m) => (
                <TableRow key={m.userId}>
                  <TableCell className="font-medium">{m.fullName}</TableCell>
                  <TableCell className="text-muted-foreground">{m.email}</TableCell>
                  <TableCell>
                    {canEdit ? (
                      <NativeSelect value={m.role} onChange={(e) => changeRole(m, e.target.value as ProjectRole)} aria-label={t('projects.roleOf', { fullName: m.fullName })}>
                        {ROLES.map((r) => (
                          <NativeSelectOption key={r} value={r}>{label(PROJECT_ROLE_LABEL, r)}</NativeSelectOption>
                        ))}
                      </NativeSelect>
                    ) : (
                      <Badge variant="outline">{label(PROJECT_ROLE_LABEL, m.role)}</Badge>
                    )}
                  </TableCell>
                  <TableCell>
                    {canEdit && (
                      <button type="button" onClick={() => remove(m)} aria-label={t('projects.remove', { fullName: m.fullName })} className="text-zinc-400 hover:text-rose-500">
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
