'use client';

import React, { useEffect, useState } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { Loader2, Search } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { label, PRIORITY_LABEL, STATUS_LABEL, TYPE_LABEL } from '@/lib/labels';
import { issueService } from '@/services/issue';
import { projectService, type ProjectDto } from '@/services/project';
import { useI18n } from '@/lib/i18n';

const STATUSES = ['BACKLOG', 'TODO', 'IN_PROGRESS', 'IN_REVIEW', 'DONE'];
const TYPES = ['EPIC', 'STORY', 'TASK', 'BUG'];
const PRIORITIES = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'];
const PAGE_SIZE = 20;

function useDebounced<T>(value: T, ms: number) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return debounced;
}

export default function IssueSearchPage() {
  const { t: tl } = useI18n();
  const [q, setQ] = useState(() =>
    typeof window === 'undefined' ? '' : (new URLSearchParams(window.location.search).get('q') ?? ''),
  );
  const [projectId, setProjectId] = useState('');
  const [status, setStatus] = useState('');
  const [type, setType] = useState('');
  const [priority, setPriority] = useState('');
  const [pageState, setPageState] = useState({ key: '', page: 0 });
  const debouncedQ = useDebounced(q, 300);

  // Any filter change resets paging; derive it from the filter key instead of an effect.
  const filterKey = [debouncedQ, projectId, status, type, priority].join('|');
  const page = pageState.key === filterKey ? pageState.page : 0;
  const setPage = (update: (p: number) => number) =>
    setPageState({ key: filterKey, page: update(page) });

  const { data: projects = [] } = useQuery({
    queryKey: ['projects', 'all'],
    queryFn: async () => (await projectService.getProjects(0, 100)).content as ProjectDto[],
  });

  const { data: result = null, isFetching: loading } = useQuery({
    queryKey: ['issues', 'search', filterKey, page],
    queryFn: () =>
      issueService.searchIssues({
        q: debouncedQ || undefined,
        projectId: projectId || undefined,
        status: status || undefined,
        type: type || undefined,
        priority: priority || undefined,
        page,
        size: PAGE_SIZE,
      }),
    placeholderData: keepPreviousData,
  });

  const select = (value: string, set: (v: string) => void, placeholder: string, options: string[], names: Record<string, string>) => (
    <NativeSelect value={value} onChange={(e) => set(e.target.value)} aria-label={placeholder}>
      <NativeSelectOption value="">{placeholder}</NativeSelectOption>
      {options.map((o) => (
        <NativeSelectOption key={o} value={o}>
          {names[o] ?? o}
        </NativeSelectOption>
      ))}
    </NativeSelect>
  );

  return (
    <div className="space-y-4 p-4 md:p-6">
      <Card>
        <CardHeader>
          <CardTitle>{tl('nav.issues')}</CardTitle>
          <CardDescription>{tl('issues.searchByKeyTitle')}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="relative">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              className="pl-9"
              placeholder={tl('issues.eGHdw12')}
              value={q}
              onChange={(e) => setQ(e.target.value)}
              aria-label={tl('issues.keyword')}
            />
          </div>
          <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
            <NativeSelect value={projectId} onChange={(e) => setProjectId(e.target.value)} aria-label={tl('dashboard.projects')}>
              <NativeSelectOption value="">{tl('issues.allProjects')}</NativeSelectOption>
              {projects.map((p) => (
                <NativeSelectOption key={p.id} value={p.id}>
                  {p.projectKey} · {p.name}
                </NativeSelectOption>
              ))}
            </NativeSelect>
            {select(status, setStatus, tl('issues.allStatuses'), STATUSES, STATUS_LABEL)}
            {select(type, setType, tl('issues.allTypes'), TYPES, TYPE_LABEL)}
            {select(priority, setPriority, tl('issues.allPriorities'), PRIORITIES, PRIORITY_LABEL)}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="pt-6">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{tl('common.key')}</TableHead>
                <TableHead>{tl('common.title')}</TableHead>
                <TableHead>{tl('common.type')}</TableHead>
                <TableHead>{tl('common.status')}</TableHead>
                <TableHead>{tl('issues.priority')}</TableHead>
                <TableHead>{tl('issues.assignee')}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {result?.content.map((i) => (
                <TableRow key={i.id}>
                  <TableCell className="whitespace-nowrap font-mono text-xs">
                    <Link href={`/projects/${i.projectKey}/board`} className="underline-offset-2 hover:underline">
                      {i.issueKey}
                    </Link>
                  </TableCell>
                  <TableCell className="max-w-md truncate">{i.title}</TableCell>
                  <TableCell>{label(TYPE_LABEL, i.issueType)}</TableCell>
                  <TableCell>
                    <Badge variant="outline">{label(STATUS_LABEL, i.status)}</Badge>
                  </TableCell>
                  <TableCell>{label(PRIORITY_LABEL, i.priority)}</TableCell>
                  <TableCell>{i.assigneeName ?? '—'}</TableCell>
                </TableRow>
              ))}
              {result && result.content.length === 0 && !loading && (
                <TableRow>
                  <TableCell colSpan={6} className="py-8 text-center text-muted-foreground">
                    {tl('issues.noIssuesMatchThe')}
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>

          <div className="mt-3 flex items-center justify-between text-sm text-muted-foreground">
            <span className="flex items-center gap-2">
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              {result ? tl('issues.results', { totalElements: result.totalElements }) : ''}
            </span>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" disabled={page === 0} onClick={() => setPage((p) => p - 1)}>
                {tl('common.previous')}
              </Button>
              <span>
                {result ? page + 1 : 0} / {result?.totalPages ?? 0}
              </span>
              <Button
                variant="outline"
                size="sm"
                disabled={!result || page + 1 >= result.totalPages}
                onClick={() => setPage((p) => p + 1)}
              >
                {tl('common.next')}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
