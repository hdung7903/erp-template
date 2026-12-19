'use client';

import React, { useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/use-auth';
import { Spinner } from '@/components/ui/spinner';
import { setSessionCookie } from '@/lib/session';
import { useDemoLockdown } from '@/hooks/use-demo-lockdown';
import { useI18n } from '@/lib/i18n';

/**
 * Guard for authentication routes (/auth/*).
 * Prevents already-authenticated users from accessing login / forgot-password /
 * reset-password pages by redirecting them back into the system.
 * Also re-syncs the httpOnly session cookie for pre-existing localStorage sessions
 * so the server-side middleware lets them back in (avoids redirect loops).
 */
export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { t } = useI18n();
  const { user, loading, accessToken } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const { locked } = useDemoLockdown();
  // Password recovery / reset (and OTP) pages are unreachable on the public demo
  const blockedInDemo = locked && !!pathname && !pathname.startsWith('/auth/login');

  useEffect(() => {
    if (blockedInDemo) router.replace('/auth/login');
  }, [blockedInDemo, router]);

  useEffect(() => {
    if (!loading && user) {
      (async () => {
        if (accessToken) {
          await setSessionCookie(accessToken);
        }
        router.replace('/dashboard');
      })();
    }
  }, [user, loading, accessToken, router]);

  if (blockedInDemo) return null;

  if (loading) {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-zinc-50 dark:bg-black">
        <div className="flex flex-col items-center gap-4">
          <Spinner className="h-10 w-10 text-zinc-900 dark:text-white" />
          <p className="text-sm font-medium text-zinc-500 dark:text-zinc-400">
            {t('auth.checkingLoginSession')}
          </p>
        </div>
      </div>
    );
  }

  // Authenticated users should not see auth pages — redirect handled in effect.
  if (user) {
    return null;
  }

  return <>{children}</>;
}
