'use client';

import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '@/lib/query-keys';
import Link from 'next/link';
import { Loader2, Workflow } from 'lucide-react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select';
import { PermissionGate } from '@/components/shared/permission-gate';
import { projectService } from '@/services/project';
import { ticketService, type TicketDto } from '@/services/ticket';
import { useI18n } from '@/lib/i18n';

interface Props {
  ticket: { id: string; issueId?: string; issueKey?: string };
  onConverted: (updated: TicketDto) => void;
}

/** Service desk: turn a client request into a backlog issue of an engineering project. */
export function ConvertTicketPanel({ ticket, onConverted }: Props) {
  const { t: tl } = useI18n();
  const queryClient = useQueryClient();
  const { data: projectsPage } = useQuery({
    queryKey: queryKeys.projects.options,
    queryFn: () => projectService.getProjects(0, 100),
    enabled: !ticket.issueId,
  });
  const projects = projectsPage?.content ?? [];
  const [projectId, setProjectId] = useState('');
  const [type, setType] = useState('TASK');
  const convertMutation = useMutation({
    mutationFn: () => ticketService.convertToIssue(ticket.id, projectId, type),
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.tickets.all }),
        queryClient.invalidateQueries({ queryKey: queryKeys.issues.all }),
      ]),
  });
  const busy = convertMutation.isPending;

  if (ticket.issueId) {
    return (
      <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-3 text-xs">
        {tl('tickets.convertedToIssue')}{' '}
        {ticket.issueKey ? (
          <Link href={`/issues?q=${ticket.issueKey}`} className="font-mono font-bold text-emerald-500 hover:underline">
            {ticket.issueKey}
          </Link>
        ) : (
          <span className="font-mono">{ticket.issueId}</span>
        )}
      </div>
    );
  }

  const convert = async () => {
    if (!projectId) return;
    try {
      const updated = await convertMutation.mutateAsync();
      toast.success(tl('common.createdInBacklog', { issueKey: updated.issueKey ?? '' }));
      onConverted(updated);
    } catch {
      // toast shown by apiFetch
    }
  };

  return (
    <PermissionGate allowedPermissions={['ISSUE_CREATE']}>
      <div className="space-y-2 rounded-xl border border-indigo-500/25 bg-indigo-500/5 p-3">
        <h5 className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-indigo-400">
          <Workflow className="h-3.5 w-3.5" /> {tl('tickets.convertToIssue')}
        </h5>
        <div className="flex flex-wrap gap-2">
          <NativeSelect value={projectId} onChange={(e) => setProjectId(e.target.value)} aria-label={tl('tickets.targetProject')}>
            <NativeSelectOption value="">{tl('tickets.selectProject')}</NativeSelectOption>
            {projects.map((p) => (
              <NativeSelectOption key={p.id} value={p.id}>
                {p.projectKey} · {p.name}
              </NativeSelectOption>
            ))}
          </NativeSelect>
          <NativeSelect value={type} onChange={(e) => setType(e.target.value)} aria-label={tl('common.issueType')}>
            {['TASK', 'STORY', 'BUG'].map((t) => (
              <NativeSelectOption key={t} value={t}>
                {t}
              </NativeSelectOption>
            ))}
          </NativeSelect>
          <Button size="sm" disabled={!projectId || busy} onClick={convert}>
            {busy && <Loader2 className="mr-1 h-3.5 w-3.5 animate-spin" />} {tl('projects.createIssue')}
          </Button>
        </div>
      </div>
    </PermissionGate>
  );
}
