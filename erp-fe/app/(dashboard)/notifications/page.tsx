'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCheck } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { label } from '@/lib/labels';
import { NOTIFICATION_TYPE_LABEL, notificationHref } from '@/lib/notification-meta';
import { notificationService, type NotificationDto } from '@/services/notification';

export default function NotificationsPage() {
  const queryClient = useQueryClient();
  const [onlyUnread, setOnlyUnread] = useState(false);

  const { data: all = [], isPending } = useQuery({
    queryKey: ['notifications'],
    queryFn: () => notificationService.getNotifications(),
  });
  const refresh = () => queryClient.invalidateQueries({ queryKey: ['notifications'] });
  const markOne = useMutation({ mutationFn: (id: string) => notificationService.markAsRead(id), onSuccess: refresh });
  const markAll = useMutation({ mutationFn: () => notificationService.markAllAsRead(), onSuccess: refresh });

  const unread = all.filter((n) => !n.isRead).length;
  const shown = onlyUnread ? all.filter((n) => !n.isRead) : all;

  const open = (n: NotificationDto) => {
    if (!n.isRead) markOne.mutate(n.id);
  };

  return (
    <div className="space-y-4 p-4 md:p-6">
      <Card>
        <CardHeader className="flex flex-row items-start justify-between gap-4">
          <div>
            <CardTitle>Thông báo</CardTitle>
            <CardDescription>
              {unread > 0 ? `${unread} thông báo chưa đọc` : 'Bạn đã đọc hết thông báo.'}
            </CardDescription>
          </div>
          <div className="flex gap-2">
            <Button variant={onlyUnread ? 'default' : 'outline'} size="sm" onClick={() => setOnlyUnread((v) => !v)}>
              Chỉ chưa đọc
            </Button>
            <Button variant="outline" size="sm" disabled={unread === 0 || markAll.isPending} onClick={() => markAll.mutate()}>
              <CheckCheck className="mr-1 h-4 w-4" /> Đánh dấu đã đọc hết
            </Button>
          </div>
        </CardHeader>
      </Card>

      <Card>
        <CardContent className="divide-y p-0">
          {isPending && <p className="p-6 text-sm text-muted-foreground">Đang tải…</p>}
          {!isPending && shown.length === 0 && (
            <p className="p-8 text-center text-sm text-muted-foreground">
              {onlyUnread ? 'Không có thông báo chưa đọc.' : 'Chưa có thông báo nào.'}
            </p>
          )}
          {shown.map((n) => {
            const href = notificationHref(n.notificationType);
            const body = (
              <div className="flex items-start gap-3 p-4">
                <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${n.isRead ? 'bg-transparent' : 'bg-blue-500'}`} aria-label={n.isRead ? 'Đã đọc' : 'Chưa đọc'} />
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center gap-2">
                    <span className={`text-sm ${n.isRead ? '' : 'font-semibold'}`}>{n.title}</span>
                    <Badge variant="outline" className="text-[10px]">
                      {label(NOTIFICATION_TYPE_LABEL, n.notificationType)}
                    </Badge>
                  </div>
                  <p className="text-sm text-muted-foreground">{n.content}</p>
                  <p className="text-xs text-muted-foreground">{new Date(n.createdAt).toLocaleString('vi-VN')}</p>
                </div>
              </div>
            );
            return href ? (
              <Link key={n.id} href={href} onClick={() => open(n)} className="block hover:bg-muted/50">
                {body}
              </Link>
            ) : (
              <button key={n.id} type="button" onClick={() => open(n)} className="block w-full text-left hover:bg-muted/50">
                {body}
              </button>
            );
          })}
        </CardContent>
      </Card>
    </div>
  );
}
