'use client';

import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '@/lib/query-keys';
import { Link2, Loader2, X } from 'lucide-react';
import { toast } from 'sonner';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select';
import { PermissionGate } from '@/components/shared/permission-gate';
import { label, STATUS_LABEL } from '@/lib/labels';
import {
  issueRelationService,
  issueService,
  type IssueDto,
  type IssueRelationDto,
  type RelationType,
} from '@/services/issue';
import { useI18n } from '@/lib/i18n';
import { lazyLabels } from '@/lib/i18n/runtime';

const LABEL = lazyLabels<RelationType>({
  BLOCKS: 'label.relation.BLOCKS',
  BLOCKED_BY: 'label.relation.BLOCKED_BY',
  RELATES: 'label.relation.RELATES',
});

/** Sub-tasks and blocks/relates links of one issue, with a small form to add a link. */
export function IssueRelationsPanel({
  issue,
  candidates,
}: {
  issue: { id: string };
  candidates: { id: string; key: string; title: string }[];
}) {
  const { t: tl } = useI18n();
  const queryClient = useQueryClient();
  const [type, setType] = useState<RelationType>('BLOCKS');
  const [target, setTarget] = useState('');

  const { data } = useQuery({
    queryKey: queryKeys.issues.relations(issue.id),
    queryFn: async () => {
      try {
        const [relations, subtasks] = await Promise.all([
          issueRelationService.list(issue.id),
          issueService.getSubtasks(issue.id),
        ]);
        return { relations, subtasks };
      } catch {
        return { relations: [] as IssueRelationDto[], subtasks: [] as IssueDto[] };
      }
    },
  });
  const relations = data?.relations ?? [];
  const subtasks = data?.subtasks ?? [];
  const reload = () => queryClient.invalidateQueries({ queryKey: queryKeys.issues.relations(issue.id) });

  const addRelation = useMutation({
    mutationFn: () => issueRelationService.add(issue.id, target, type),
    onSuccess: reload,
  });
  const removeRelation = useMutation({
    mutationFn: (id: string) => issueRelationService.remove(id),
    onSuccess: reload,
  });
  const busy = addRelation.isPending;

  const add = async () => {
    if (!target) return;
    try {
      await addRelation.mutateAsync();
      setTarget('');
    } catch {
      // toast shown by apiFetch
    }
  };

  const remove = async (id: string) => {
    try {
      await removeRelation.mutateAsync(id);
      toast.success(tl('projects.linkRemoved'));
    } catch {
      // handled
    }
  };

  const linkable = candidates.filter((c) => c.id !== issue.id);

  return (
    <div className="space-y-3">
      {subtasks.length > 0 && (
        <div className="space-y-1.5">
          <h4 className="text-xs font-semibold uppercase tracking-wide text-zinc-500">Sub-task ({subtasks.length})</h4>
          <ul className="space-y-1">
            {subtasks.map((s) => (
              <li key={s.id} className="flex items-center gap-2 text-xs">
                <span className="font-mono text-zinc-500">{s.issueKey}</span>
                <span className="flex-1 truncate">{s.title}</span>
                <Badge variant="outline" className="text-[10px]">{label(STATUS_LABEL, s.status)}</Badge>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="space-y-1.5">
        <h4 className="flex items-center gap-1 text-xs font-semibold uppercase tracking-wide text-zinc-500">
          <Link2 className="h-3 w-3" /> {tl('projects.linkIssue')}
        </h4>
        {relations.length === 0 && <p className="text-xs text-zinc-400">{tl('projects.noLinksYet')}</p>}
        <ul className="space-y-1">
          {relations.map((r) => (
            <li key={r.id} className="flex items-center gap-2 text-xs">
              <span className={`w-24 shrink-0 font-semibold ${r.type === 'BLOCKED_BY' && r.status !== 'DONE' ? 'text-rose-500' : 'text-zinc-500'}`}>
                {LABEL[r.type]}
              </span>
              <span className="font-mono">{r.issueKey}</span>
              <span className="flex-1 truncate">{r.title}</span>
              <Badge variant="outline" className="text-[10px]">{label(STATUS_LABEL, r.status)}</Badge>
              <PermissionGate allowedPermissions={['ISSUE_CREATE']}>
                <button type="button" onClick={() => remove(r.id)} aria-label={tl('projects.unlink', { issueKey: r.issueKey })} className="text-zinc-400 hover:text-rose-500">
                  <X className="h-3.5 w-3.5" />
                </button>
              </PermissionGate>
            </li>
          ))}
        </ul>

        <PermissionGate allowedPermissions={['ISSUE_CREATE']}>
          <div className="flex flex-wrap gap-1.5 pt-1">
            <NativeSelect value={type} onChange={(e) => setType(e.target.value as RelationType)} aria-label={tl('projects.linkType')}>
              {(Object.keys(LABEL) as RelationType[]).map((t) => (
                <NativeSelectOption key={t} value={t}>{LABEL[t]}</NativeSelectOption>
              ))}
            </NativeSelect>
            <NativeSelect value={target} onChange={(e) => setTarget(e.target.value)} aria-label={tl('projects.targetIssue')} className="min-w-40 flex-1">
              <NativeSelectOption value="">{tl('projects.selectIssue2')}</NativeSelectOption>
              {linkable.map((c) => (
                <NativeSelectOption key={c.id} value={c.id}>{c.key} · {c.title.slice(0, 40)}</NativeSelectOption>
              ))}
            </NativeSelect>
            <Button size="sm" variant="outline" disabled={!target || busy} onClick={add}>
              {busy && <Loader2 className="mr-1 h-3.5 w-3.5 animate-spin" />} {tl('common.add')}
            </Button>
          </div>
        </PermissionGate>
      </div>
    </div>
  );
}
