'use client';

import React, { useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { useAuth } from '@/hooks/use-auth';
import { AppShell } from '@/components/layout/app-shell';
import { Spinner } from '@/components/ui/spinner';
import { ForcePasswordChange } from '@/components/auth/force-password-change';
import { toast } from 'sonner';
import { useI18n } from '@/lib/i18n';
import { tr } from '@/lib/i18n/runtime';

/**
 * Routes that require a specific permission to access.
 * Matched by path prefix; routes not listed are available to any authenticated user.
 * Kept consistent with the sidebar nav gating.
 */
const ROUTE_PERMISSIONS: { prefix: string; permission: string }[] = [
  { prefix: '/hrm/employees', permission: 'USER_VIEW' },
  { prefix: '/hrm/contracts', permission: 'CONTRACT_VIEW' },
];

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { t } = useI18n();
  const { user, loading, requirePasswordChange, hasPermission, permissionsReady, myPermissionsStatus, loadMyPermissions } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  // Load the server-side permission set once per session (non-admins cannot read the role matrix)
  useEffect(() => {
    if (user && myPermissionsStatus === 'idle') void loadMyPermissions();
  }, [user, myPermissionsStatus, loadMyPermissions]);

  // 1. Authentication guard
  useEffect(() => {
    if (!loading && !user) {
      router.replace('/auth/login');
    }
  }, [user, loading, router]);

  // 2. Authorization (permission) guard per route
  useEffect(() => {
    if (loading || !user || requirePasswordChange) return;
    const match = ROUTE_PERMISSIONS.find((r) => pathname.startsWith(r.prefix));
    if (match && !hasPermission(match.permission)) {
      toast.error(tr('common.youDoNotHave'));
      router.replace('/dashboard');
    }
  }, [pathname, user, loading, requirePasswordChange, hasPermission, router]);

  if (loading || (user && !permissionsReady)) {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-zinc-50 dark:bg-black">
        <div className="flex flex-col items-center gap-4">
          <Spinner className="h-10 w-10 text-zinc-900 dark:text-white" />
          <p className="text-sm font-medium text-zinc-500 dark:text-zinc-400">
            {t('common.loadingData')}
          </p>
        </div>
      </div>
    );
  }

  if (!user) {
    return null; // will redirect in useEffect
  }

  // Force first-time password change before granting access to the system
  if (requirePasswordChange) {
    return <ForcePasswordChange />;
  }

  // Block rendering of a restricted page while the redirect is in flight
  const restricted = ROUTE_PERMISSIONS.find((r) => pathname.startsWith(r.prefix));
  if (restricted && !hasPermission(restricted.permission)) {
    return null;
  }

  return <AppShell>{children}</AppShell>;
}
