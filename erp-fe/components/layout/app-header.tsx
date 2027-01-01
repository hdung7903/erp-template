'use client';

import type { WsNotification } from '@/types/realtime';
import React, { useCallback } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/hooks/use-auth';
import { useI18n } from '@/lib/i18n';
import { LanguageSwitcher } from '@/components/language-switcher';
import {
  Bell,
  Search,
  Shield,
  Briefcase,
  FolderDot,
  Code,
  User as 
  CheckCircle2,
  CalendarDays,
  MessageSquareDiff,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { Button } from '@/components/ui/button';
import { SidebarTrigger } from '@/components/ui/sidebar';
import { Separator } from '@/components/ui/separator';
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb';
import { toast } from 'sonner';
import { notificationService, NotificationDto } from '@/services/notification';
import { useWebSocket } from '@/hooks/use-websocket';
import { DemoLockdownBadge } from '@/components/demo-lockdown-badge';

export const AppHeader: React.FC = () => {
  const pathname = usePathname();
  const { user, currentRole } = useAuth();
  const { t } = useI18n();
  const queryClient = useQueryClient();
  // Same key as the notifications page, so both share one cache entry.
  const { data: notifications = [] as NotificationDto[] } = useQuery({
    queryKey: ['notifications'],
    queryFn: () => notificationService.getNotifications(),
    enabled: !!user,
  });

  const onNotification = useCallback((notif: WsNotification) => {
    queryClient.setQueryData<NotificationDto[]>(['notifications'], (prev = []) => [
      {
        id: notif.id,
        userId: user?.id || '',
        title: notif.title,
        content: notif.content,
        notificationType: notif.notificationType,
        isRead: false,
        referenceId: notif.referenceId,
        createdAt: notif.createdAt
      },
      ...prev
    ]);

    toast(notif.title, {
      description: notif.content,
    });
  }, [user?.id, queryClient]);

  useWebSocket({
    onNotification
  });

  const markAllRead = useMutation({
    mutationFn: () => notificationService.markAllAsRead(),
    onSuccess: () => {
      queryClient.setQueryData<NotificationDto[]>(['notifications'], (prev = []) =>
        prev.map((n) => ({ ...n, isRead: true })),
      );
      toast.success(t('header.markAllReadDone'));
    },
  });
  const markRead = useMutation({
    mutationFn: (id: string) => notificationService.markAsRead(id),
    onSuccess: (_data, id) => {
      queryClient.setQueryData<NotificationDto[]>(['notifications'], (prev = []) =>
        prev.map((n) => (n.id === id ? { ...n, isRead: true } : n)),
      );
    },
  });
  // apiFetch already toasts failures; the handlers keep their previous async signature.
  const handleMarkAllRead = () => markAllRead.mutateAsync().catch(() => undefined);
  const handleMarkAsRead = (id: string) => markRead.mutateAsync(id).catch(() => undefined);

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  const getNotificationIcon = (type: string) => {
    switch (type?.toUpperCase()) {
      case 'LEAVE':
        return <CalendarDays className="h-4 w-4 text-sky-500" />;
      case 'KANBAN':
      case 'ISSUE':
        return <CheckCircle2 className="h-4 w-4 text-emerald-500" />;
      case 'TICKET':
      case 'MILESTONE_DUE':
      case 'CONTRACT_EXPIRY':
        return <Bell className="h-4 w-4 text-amber-500" />;
      case 'TIMESHEET':
        return <CheckCircle2 className="h-4 w-4 text-indigo-500" />;
      case 'CHAT':
      default:
        return <MessageSquareDiff className="h-4 w-4 text-purple-500" />;
    }
  };

  const getFriendlyTime = (dateStr: string) => {
    try {
      const date = new Date(dateStr);
      const now = new Date();
      const diffMs = now.getTime() - date.getTime();
      const diffMins = Math.floor(diffMs / 60000);
      if (diffMins < 1) return t('header.justNow');
      if (diffMins < 60) return t('header.minutesAgo', { n: diffMins });
      const diffHours = Math.floor(diffMins / 60);
      if (diffHours < 24) return t('header.hoursAgo', { n: diffHours });
      return date.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' });
    } catch {
      return '';
    }
  };

  // Breadcrumb generator
  const getBreadcrumbs = () => {
    const segments = pathname.split('/').filter(Boolean);
    if (segments.length === 0) {
      return [{ label: t('header.overview'), href: '/dashboard', active: true }];
    }

    const breadcrumbs = [{ label: t('header.home'), href: '/dashboard', active: false }];
    
    let currentHref = '';
    segments.forEach((seg, index) => {
      currentHref += `/${seg}`;
      let label = seg;
      const isProjectKey = segments[index - 1] === 'projects' && !['members'].includes(seg);
      if (isProjectKey) {
        label = seg.toUpperCase();
        // A project key has no page of its own; link back to the list instead of a 404
        currentHref = '/projects/' + seg;
      }
      else if (seg === 'dashboard') label = t('header.overview');
      else if (seg === 'hrm') label = t('header.hrm');
      else if (seg === 'employees') label = t('header.employees');
      else if (seg === 'contracts') label = t('header.contracts');
      else if (seg === 'timekeeping') label = t('header.timekeeping');
      else if (seg === 'payroll') label = t('header.payroll');
      else if (seg === 'payslips') label = t('header.payslips');
      else if (seg === 'leaves') label = t('header.leaves');
      else if (seg === 'projects') label = t('header.projects');
      else if (seg === 'board') label = t('header.board');
      else if (seg === 'members') label = t('header.members');
      else if (seg === 'releases') label = t('header.releases');
      else if (seg === 'epics') label = t('header.epics');
      else if (seg === 'reports') label = t('header.reports');
      else if (seg === 'issues') label = t('header.issues');
      else if (seg === 'audit-logs') label = t('header.auditLogs');
      else if (seg === 'notifications') label = t('header.notifications');
      else if (seg === 'resources') label = t('header.resources');
      else if (seg === 'billing') label = t('header.billing');
      else if (seg === 'timesheet') label = t('header.timesheet');
      else if (seg === 'tickets') label = t('header.tickets');
      else if (seg === 'settings') label = t('header.settings');
      else if (seg === 'profile') label = t('header.profile');
      else if (seg === 'backlog') label = t('header.backlog');
      else if (seg === 'calendar') label = t('header.calendar');
      else if (seg === 'chat') label = t('header.chat');

      breadcrumbs.push({
        label: label.charAt(0).toUpperCase() + label.slice(1),
        href: isProjectKey ? '/projects' : currentHref,
        active: index === segments.length - 1,
      });
    });

    return breadcrumbs;
  };

  const getRoleBadge = () => {
    switch (currentRole) {
      case 'ADMIN':
        return (
          <Badge className="bg-rose-50 text-rose-700 border border-rose-200 shadow-none hover:bg-rose-50 dark:bg-rose-950/20 dark:text-rose-400 dark:border-rose-900/50 flex items-center gap-1 py-1 px-2.5">
            <Shield className="h-3 w-3" /> {t('role.ADMIN')}
          </Badge>
        );
      case 'HR_MANAGER':
        return (
          <Badge className="bg-sky-50 text-sky-700 border border-sky-200 shadow-none hover:bg-sky-50 dark:bg-sky-950/20 dark:text-sky-400 dark:border-sky-900/50 flex items-center gap-1 py-1 px-2.5">
            <Briefcase className="h-3 w-3" /> {t('role.HR_MANAGER')}
          </Badge>
        );
      case 'PROJECT_MANAGER':
        return (
          <Badge className="bg-amber-50 text-amber-700 border border-amber-200 shadow-none hover:bg-amber-50 dark:bg-amber-950/20 dark:text-amber-400 dark:border-amber-900/50 flex items-center gap-1 py-1 px-2.5">
            <FolderDot className="h-3 w-3" /> {t('role.PROJECT_MANAGER')}
          </Badge>
        );
      case 'DEVELOPER':
      default:
        return (
          <Badge className="bg-teal-50 text-teal-700 border border-teal-200 shadow-none hover:bg-teal-50 dark:bg-teal-950/20 dark:text-teal-400 dark:border-teal-900/50 flex items-center gap-1 py-1 px-2.5">
            <Code className="h-3 w-3" /> {t('role.member')}
          </Badge>
        );
    }
  };

  return (
    <header className="flex h-16 w-full items-center justify-between gap-2 border-b border-zinc-200 bg-white px-4 md:px-8 dark:border-zinc-800 dark:bg-zinc-950">
      {/* Left side: Breadcrumbs */}
      <div className="flex min-w-0 items-center gap-2">
        <SidebarTrigger className="-ml-1 text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-50" />
        <Separator orientation="vertical" className="mr-2 h-4 bg-zinc-200 dark:bg-zinc-800" />
        <Breadcrumb className="min-w-0 overflow-hidden">
          <BreadcrumbList>
            {getBreadcrumbs().map((crumb, idx) => {
              const isLast = idx === getBreadcrumbs().length - 1;
              return (
                <React.Fragment key={idx}>
                  {idx > 0 && <BreadcrumbSeparator className="text-zinc-400 dark:text-zinc-600" />}
                  <BreadcrumbItem>
                    {isLast ? (
                      <BreadcrumbPage className="text-sm font-semibold text-zinc-800 dark:text-zinc-200">
                        {crumb.label}
                      </BreadcrumbPage>
                    ) : (
                      <BreadcrumbLink asChild>
                        <Link href={crumb.href || '#'} className="text-sm font-medium text-zinc-500 hover:text-zinc-700 dark:text-zinc-400 dark:hover:text-zinc-200 transition-colors">
                          {crumb.label}
                        </Link>
                      </BreadcrumbLink>
                    )}
                  </BreadcrumbItem>
                </React.Fragment>
              );
            })}
          </BreadcrumbList>
        </Breadcrumb>
      </div>

      {/* Right side: Search, Role Status, Notifications, Profile */}
      <div className="flex shrink-0 items-center gap-3 md:gap-6">
        {/* Search */}
        <div className="relative w-64 hidden md:block">
          <Search className="absolute top-2.5 left-3 h-4 w-4 text-zinc-400" />
          <input
            type="text"
            placeholder={t('header.searchPlaceholder')}
            className="w-full rounded-xl border border-zinc-200 bg-zinc-50 py-1.5 pr-4 pl-9 text-xs font-medium outline-none transition-all placeholder:text-zinc-400 focus:border-zinc-300 dark:border-zinc-800 dark:bg-zinc-900/40 dark:focus:border-zinc-700"
          />
        </div>

        <LanguageSwitcher />

        <DemoLockdownBadge className="hidden sm:inline-flex" />

        {/* Role Badge Indicator */}
        {getRoleBadge()}

        {/* Notification Bell with Popover */}
        <Popover>
          <PopoverTrigger asChild>
            <Button
              variant="outline"
              size="icon"
              aria-label={t('header.notifications')}
              className="relative h-9 w-9 rounded-xl border-zinc-200 dark:border-zinc-800 dark:bg-zinc-950"
            >
              <Bell className="h-4 w-4 text-zinc-600 dark:text-zinc-400" />
              {unreadCount > 0 && (
                <span className="absolute -top-1.5 -right-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-rose-500 text-xxs font-bold text-white shadow-sm animate-pulse">
                  {unreadCount}
                </span>
              )}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-80 p-0 rounded-xl border-zinc-200 dark:border-zinc-800 dark:bg-zinc-950" align="end">
            <div className="flex items-center justify-between border-b border-zinc-100 p-4 dark:border-zinc-800">
              <h4 className="text-sm font-bold text-zinc-900 dark:text-zinc-50">{t('header.notifications')}</h4>
              {unreadCount > 0 && (
                <button
                  onClick={handleMarkAllRead}
                  className="text-xs font-medium text-amber-600 hover:text-amber-700 dark:text-amber-400"
                >
                  {t('header.markAllRead')}
                </button>
              )}
            </div>
            <div className="max-h-80 overflow-y-auto">
              {notifications.length === 0 ? (
                <div className="p-8 text-center text-xs text-zinc-400 dark:text-zinc-500">
                  {t('header.noNotifications')}
                </div>
              ) : (
                notifications.map((notif) => (
                  <div
                    key={notif.id}
                    onClick={() => !notif.isRead && handleMarkAsRead(notif.id)}
                    className={`flex gap-3 border-b border-zinc-50 p-4 last:border-0 hover:bg-zinc-50 dark:border-zinc-900/50 dark:hover:bg-zinc-900/20 cursor-pointer transition-colors ${
                      !notif.isRead ? 'bg-zinc-50/50 dark:bg-zinc-900/10' : ''
                    }`}
                  >
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-zinc-100 dark:bg-zinc-900">
                      {getNotificationIcon(notif.notificationType)}
                    </div>
                    <div className="space-y-1">
                      <p className={`text-xs font-semibold ${!notif.isRead ? 'text-zinc-900 dark:text-zinc-50' : 'text-zinc-600 dark:text-zinc-400'}`}>
                        {notif.title}
                      </p>
                      <p className="text-xxs text-zinc-500 dark:text-zinc-400 leading-normal">
                        {notif.content}
                      </p>
                      <p className="text-xxxxs text-zinc-400 dark:text-zinc-500 font-mono">
                        {getFriendlyTime(notif.createdAt)}
                      </p>
                    </div>
                  </div>
                ))
              )}
            </div>
            <div className="border-t border-zinc-100 p-3 text-center dark:border-zinc-800">
              <Link href="/notifications" className="text-xs font-semibold text-zinc-500 hover:text-zinc-700 dark:text-zinc-400">
                {t('header.viewAllNotifications')}
              </Link>
            </div>
          </PopoverContent>
        </Popover>
      </div>
    </header>
  );
};
