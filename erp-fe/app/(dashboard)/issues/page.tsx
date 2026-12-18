'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Loader2, Search } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { issueService, type IssueSearchResult } from '@/services/issue';
import { projectService, type ProjectDto } from '@/services/project';

const STATUSES = ['TODO', 'IN_PROGRESS', 'IN_REVIEW', 'DONE'];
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
  const [projects, setProjects] = useState<ProjectDto[]>([]);
  const [q, setQ] = useState('');
  const [projectId, setProjectId] = useState('');
  const [status, setStatus] = useState('');
  const [type, setType] = useState('');
  const [priority, setPriority] = useState('');
  const [page, setPage] = useState(0);
  const [result, setResult] = useState<IssueSearchResult | null>(null);
  const [loading, setLoading] = useState(false);
  const debouncedQ = useDebounced(q, 300);

  useEffect(() => {
    const initial = new URLSearchParams(window.location.search).get('q');
    if (initial) setQ(initial);
  }, []);

  useEffect(() => {
    projectService.getProjects(0, 100).then((r) => setProjects(r.content)).catch(() => {});
  }, []);

  // Any filter change goes back to the first page.
  useEffect(() => setPage(0), [debouncedQ, projectId, status, type, priority]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    issueService
      .searchIssues({
        q: debouncedQ || undefined,
        projectId: projectId || undefined,
        status: status || undefined,
        type: type || undefined,
        priority: priority || undefined,
        page,
        size: PAGE_SIZE,
      })
      .then((r) => !cancelled && setResult(r))
      .catch(() => {})
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [debouncedQ, projectId, status, type, priority, page]);

  const select = (value: string, set: (v: string) => void, label: string, options: string[]) => (
    <NativeSelect value={value} onChange={(e) => set(e.target.value)} aria-label={label}>
      <NativeSelectOption value="">{label}</NativeSelectOption>
      {options.map((o) => (
        <NativeSelectOption key={o} value={o}>
          {o}
        </NativeSelectOption>
      ))}
    </NativeSelect>
  );

  return (
    <div className="space-y-4 p-4 md:p-6">
      <Card>
        <CardHeader>
          <CardTitle>Tìm kiếm issue</CardTitle>
          <CardDescription>Tìm theo mã, tiêu đề hoặc mô tả, rồi lọc theo dự án, trạng thái, loại và độ ưu tiên.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="relative">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              className="pl-9"
              placeholder="Ví dụ: HDW-12, đăng nhập, crash…"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              aria-label="Từ khóa"
            />
          </div>
          <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
            <NativeSelect value={projectId} onChange={(e) => setProjectId(e.target.value)} aria-label="Dự án">
              <NativeSelectOption value="">Mọi dự án</NativeSelectOption>
              {projects.map((p) => (
                <NativeSelectOption key={p.id} value={p.id}>
                  {p.projectKey} · {p.name}
                </NativeSelectOption>
              ))}
            </NativeSelect>
            {select(status, setStatus, 'Mọi trạng thái', STATUSES)}
            {select(type, setType, 'Mọi loại', TYPES)}
            {select(priority, setPriority, 'Mọi ưu tiên', PRIORITIES)}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="pt-6">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Mã</TableHead>
                <TableHead>Tiêu đề</TableHead>
                <TableHead>Loại</TableHead>
                <TableHead>Trạng thái</TableHead>
                <TableHead>Ưu tiên</TableHead>
                <TableHead>Người nhận</TableHead>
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
                  <TableCell>{i.issueType}</TableCell>
                  <TableCell>
                    <Badge variant="outline">{i.status}</Badge>
                  </TableCell>
                  <TableCell>{i.priority}</TableCell>
                  <TableCell>{i.assigneeName ?? '—'}</TableCell>
                </TableRow>
              ))}
              {result && result.content.length === 0 && !loading && (
                <TableRow>
                  <TableCell colSpan={6} className="py-8 text-center text-muted-foreground">
                    Không có issue nào khớp bộ lọc.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>

          <div className="mt-3 flex items-center justify-between text-sm text-muted-foreground">
            <span className="flex items-center gap-2">
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              {result ? `${result.totalElements} kết quả` : ''}
            </span>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" disabled={page === 0} onClick={() => setPage((p) => p - 1)}>
                Trước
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
                Sau
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
