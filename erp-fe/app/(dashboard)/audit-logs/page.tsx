'use client';

import { useState } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { Loader2 } from 'lucide-react';

import { AccessDenied } from '@/components/shared/access-denied';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useAuth } from '@/hooks/use-auth';
import { useDebounced } from '@/hooks/use-debounced';
import { apiFetch } from '@/lib/api-client';
import { AUDIT_ACTION_LABEL, AUDIT_ENTITY_LABEL, label } from '@/lib/labels';

interface AuditEntry {
  id: string;
  userEmail: string;
  action: string;
  entityName: string;
  entityId: string;
  createdAt: string;
}

interface AuditPage {
  content: AuditEntry[];
  totalElements: number;
  page: number;
  size: number;
}

const PAGE_SIZE = 20;

export default function AuditLogsPage() {
  const { hasPermission } = useAuth();
  const allowed = hasPermission('ADMIN_DASHBOARD');
  const [entity, setEntity] = useState('');
  const [action, setAction] = useState('');
  const [user, setUser] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [pageState, setPageState] = useState({ key: '', page: 0 });
  const debouncedUser = useDebounced(user, 300);

  // Changing any filter returns to the first page; derived from the filter key, not an effect.
  const filterKey = [entity, action, debouncedUser, from, to].join('|');
  const page = pageState.key === filterKey ? pageState.page : 0;
  const setPage = (next: number) => setPageState({ key: filterKey, page: next });

  const { data: entities = [] } = useQuery({
    queryKey: ['audit-logs', 'entities'],
    queryFn: () => apiFetch<string[]>('/api/v1/audit-logs/entities', { method: 'GET', showErrorToast: false }),
    enabled: allowed,
  });

  const { data: result, isFetching } = useQuery({
    queryKey: ['audit-logs', filterKey, page],
    queryFn: () =>
      apiFetch<AuditPage>('/api/v1/audit-logs', {
        method: 'GET',
        params: {
          entity: entity || undefined,
          action: action || undefined,
          user: debouncedUser || undefined,
          from: from || undefined,
          to: to || undefined,
          page,
          size: PAGE_SIZE,
        },
      }),
    placeholderData: keepPreviousData,
    enabled: allowed,
  });

  if (!allowed) return <AccessDenied what="nhật ký thay đổi" />;

  const totalPages = result ? Math.max(1, Math.ceil(result.totalElements / PAGE_SIZE)) : 0;

  return (
    <div className="space-y-4 p-4 md:p-6">
      <Card>
        <CardHeader>
          <CardTitle>Nhật ký thay đổi</CardTitle>
          <CardDescription>Ai đã tạo, sửa hoặc xóa dữ liệu nào, và vào lúc nào.</CardDescription>
        </CardHeader>
        <CardContent className="grid grid-cols-2 gap-2 md:grid-cols-5">
          <NativeSelect value={entity} onChange={(e) => setEntity(e.target.value)} aria-label="Đối tượng">
            <NativeSelectOption value="">Mọi đối tượng</NativeSelectOption>
            {entities.map((n) => (
              <NativeSelectOption key={n} value={n}>
                {label(AUDIT_ENTITY_LABEL, n)}
              </NativeSelectOption>
            ))}
          </NativeSelect>
          <NativeSelect value={action} onChange={(e) => setAction(e.target.value)} aria-label="Hành động">
            <NativeSelectOption value="">Mọi hành động</NativeSelectOption>
            {Object.entries(AUDIT_ACTION_LABEL).map(([k, v]) => (
              <NativeSelectOption key={k} value={k}>
                {v}
              </NativeSelectOption>
            ))}
          </NativeSelect>
          <Input placeholder="Email người thực hiện" value={user} onChange={(e) => setUser(e.target.value)} aria-label="Người thực hiện" />
          <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} aria-label="Từ ngày" />
          <Input type="date" value={to} onChange={(e) => setTo(e.target.value)} aria-label="Đến ngày" />
        </CardContent>
      </Card>

      <Card>
        <CardContent className="pt-6">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Thời gian</TableHead>
                <TableHead>Người thực hiện</TableHead>
                <TableHead>Hành động</TableHead>
                <TableHead>Đối tượng</TableHead>
                <TableHead>Mã đối tượng</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {result?.content.map((e) => (
                <TableRow key={e.id}>
                  <TableCell className="whitespace-nowrap text-xs">{new Date(e.createdAt).toLocaleString('vi-VN')}</TableCell>
                  <TableCell>{e.userEmail === 'SYSTEM' ? 'Hệ thống' : e.userEmail || '—'}</TableCell>
                  <TableCell>
                    <Badge variant="outline">{label(AUDIT_ACTION_LABEL, e.action)}</Badge>
                  </TableCell>
                  <TableCell>{label(AUDIT_ENTITY_LABEL, e.entityName)}</TableCell>
                  <TableCell className="font-mono text-xs text-muted-foreground">{e.entityId.slice(0, 8)}</TableCell>
                </TableRow>
              ))}
              {result && result.content.length === 0 && !isFetching && (
                <TableRow>
                  <TableCell colSpan={5} className="py-8 text-center text-muted-foreground">
                    Chưa có bản ghi nào khớp bộ lọc.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
          <div className="mt-3 flex items-center justify-between text-sm text-muted-foreground">
            <span className="flex items-center gap-2">
              {isFetching && <Loader2 className="h-4 w-4 animate-spin" />}
              {result ? `${result.totalElements} bản ghi` : ''}
            </span>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" disabled={page === 0} onClick={() => setPage(page - 1)}>
                Trước
              </Button>
              <span>
                {result ? page + 1 : 0} / {totalPages}
              </span>
              <Button variant="outline" size="sm" disabled={!result || page + 1 >= totalPages} onClick={() => setPage(page + 1)}>
                Sau
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
