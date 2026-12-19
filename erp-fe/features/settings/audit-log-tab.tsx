'use client';

import React, { useState } from 'react';
import { ChevronLeft, ChevronRight, ScrollText } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useLoader } from '@/hooks/use-loader';
import { auditService, type AuditLogDto } from '@/services/audit';

const PAGE_SIZE = 20;
const ACTION_LABEL: Record<AuditLogDto['action'], string> = { CREATE: 'Tạo', UPDATE: 'Sửa', DELETE: 'Xoá' };
const ACTION_STYLE: Record<AuditLogDto['action'], string> = {
  CREATE: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-400',
  UPDATE: 'bg-amber-50 text-amber-700 dark:bg-amber-950/30 dark:text-amber-400',
  DELETE: 'bg-rose-50 text-rose-700 dark:bg-rose-950/30 dark:text-rose-400',
};
const selectCls =
  'h-9 rounded-xl border border-zinc-200 bg-transparent px-3 text-xs dark:border-zinc-800 dark:bg-zinc-950';

/** Admin-only view of who changed what, backed by `GET /api/v1/audit-logs`. */
export function AuditLogTab() {
  const [entity, setEntity] = useState('');
  const [action, setAction] = useState('');
  const [user, setUser] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [page, setPage] = useState(0);

  const { data: entities } = useLoader(['audit-entities'], () => auditService.entities());
  const { data, loading } = useLoader(['audit-logs', entity, action, user, from, to, page], () =>
    auditService.search({
      entity: entity || undefined,
      action: action || undefined,
      user: user || undefined,
      from: from || undefined,
      to: to || undefined,
      page,
      size: PAGE_SIZE,
    }),
  );

  const filtered = (setter: (v: string) => void) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setter(e.target.value);
    setPage(0);
  };

  return (
    <Card className="dark:border-zinc-800 dark:bg-zinc-950/40 animate-in fade-in duration-300">
      <CardHeader>
        <div className="flex items-center gap-2.5">
          <div className="rounded-lg bg-indigo-500/10 p-2 text-indigo-500"><ScrollText className="h-5 w-5" /></div>
          <div>
            <CardTitle className="text-base font-bold">Nhật ký hoạt động</CardTitle>
            <CardDescription className="text-xxs">Ai đã tạo, sửa hoặc xoá dữ liệu nào và vào lúc nào.</CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
          <div className="space-y-1">
            <Label htmlFor="audit-entity" className="text-xs">Đối tượng</Label>
            <select id="audit-entity" className={`${selectCls} w-full`} value={entity} onChange={filtered(setEntity)}>
              <option value="">Tất cả</option>
              {(entities ?? []).map((n) => <option key={n} value={n}>{n}</option>)}
            </select>
          </div>
          <div className="space-y-1">
            <Label htmlFor="audit-action" className="text-xs">Hành động</Label>
            <select id="audit-action" className={`${selectCls} w-full`} value={action} onChange={filtered(setAction)}>
              <option value="">Tất cả</option>
              {Object.entries(ACTION_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </div>
          <div className="space-y-1">
            <Label htmlFor="audit-user" className="text-xs">Người thực hiện</Label>
            <Input id="audit-user" className="h-9 rounded-xl text-xs" placeholder="email…" value={user} onChange={filtered(setUser)} />
          </div>
          <div className="space-y-1">
            <Label htmlFor="audit-from" className="text-xs">Từ ngày</Label>
            <Input id="audit-from" type="date" className="h-9 rounded-xl text-xs" value={from} onChange={filtered(setFrom)} />
          </div>
          <div className="space-y-1">
            <Label htmlFor="audit-to" className="text-xs">Đến ngày</Label>
            <Input id="audit-to" type="date" className="h-9 rounded-xl text-xs" value={to} onChange={filtered(setTo)} />
          </div>
        </div>

        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Thời gian</TableHead><TableHead>Người thực hiện</TableHead>
              <TableHead>Hành động</TableHead><TableHead>Đối tượng</TableHead><TableHead>Mã</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {(data?.content ?? []).map((row) => (
              <TableRow key={row.id}>
                <TableCell className="whitespace-nowrap font-mono text-xs">{new Date(row.createdAt).toLocaleString('vi-VN')}</TableCell>
                <TableCell className="text-xs">{row.userEmail ?? 'SYSTEM'}</TableCell>
                <TableCell><Badge className={`border-none shadow-none text-xxs ${ACTION_STYLE[row.action]}`}>{ACTION_LABEL[row.action]}</Badge></TableCell>
                <TableCell className="text-xs font-semibold">{row.entityName}</TableCell>
                <TableCell className="font-mono text-xxs text-zinc-500" title={row.entityId}>{row.entityId.slice(0, 8)}</TableCell>
              </TableRow>
            ))}
            {!loading && (data?.content.length ?? 0) === 0 && (
              <TableRow><TableCell colSpan={5} className="py-8 text-center text-xs text-zinc-500">Không có bản ghi nào khớp bộ lọc.</TableCell></TableRow>
            )}
          </TableBody>
        </Table>

        <div className="flex items-center justify-between text-xs text-zinc-500">
          <span>{data ? `${data.totalElements} bản ghi · trang ${data.number + 1}/${Math.max(1, data.totalPages)}` : 'Đang tải…'}</span>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" disabled={page === 0} onClick={() => setPage((p) => p - 1)} aria-label="Trang trước"><ChevronLeft className="h-4 w-4" /></Button>
            <Button variant="outline" size="sm" disabled={!data || page + 1 >= data.totalPages} onClick={() => setPage((p) => p + 1)} aria-label="Trang sau"><ChevronRight className="h-4 w-4" /></Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
