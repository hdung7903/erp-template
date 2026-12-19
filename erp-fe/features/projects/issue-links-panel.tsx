'use client';

import React, { useEffect, useState } from 'react';
import { GitCommitHorizontal, GitPullRequest } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { issueLinkService, type IssueLinkDto } from '@/services/issue';
import { lazyLabels } from '@/lib/i18n/runtime';

const STATE_LABEL: Record<string, string> = lazyLabels({
  OPEN: 'label.link.state.OPEN',
  MERGED: 'label.link.state.MERGED',
  CLOSED: 'label.link.state.CLOSED',
});

/** Commits and PRs from GitHub whose message/branch mentions this issue's key. */
export function IssueLinksPanel({ issueId }: { issueId: string }) {
  const [links, setLinks] = useState<IssueLinkDto[] | null>(null);

  useEffect(() => {
    let cancelled = false;
    issueLinkService
      .getLinks(issueId)
      .then((l) => !cancelled && setLinks(l))
      .catch(() => !cancelled && setLinks([]));
    return () => {
      cancelled = true;
    };
  }, [issueId]);

  if (!links || links.length === 0) return null;

  return (
    <div className="space-y-2">
      <h4 className="text-xs font-semibold text-zinc-500 uppercase tracking-wide">GitHub</h4>
      <ul className="space-y-1.5">
        {links.map((l) => {
          const Icon = l.linkType === 'PULL_REQUEST' ? GitPullRequest : GitCommitHorizontal;
          return (
            <li key={l.id} className="flex items-center gap-2 text-xs">
              <Icon className="h-3.5 w-3.5 shrink-0 text-zinc-400" />
              {l.url ? (
                <a href={l.url} target="_blank" rel="noopener noreferrer" className="font-mono text-indigo-600 hover:underline">
                  {l.ref}
                </a>
              ) : (
                <span className="font-mono">{l.ref}</span>
              )}
              <span className="truncate flex-1" title={l.title}>{l.title}</span>
              {l.state && <Badge variant="outline" className="text-[10px]">{STATE_LABEL[l.state] ?? l.state}</Badge>}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
