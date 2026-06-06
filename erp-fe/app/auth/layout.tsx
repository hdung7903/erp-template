'use client';

import React, { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/use-auth';
import { Spinner } from '@/components/ui/spinner';
import { setSessionCookie } from '@/lib/session';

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
  const { user, loading, accessToken } = useAuth();
  const router = useRouter();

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

  if (loading) {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-zinc-50 dark:bg-black">
        <div className="flex flex-col items-center gap-4">
          <Spinner className="h-10 w-10 text-zinc-900 dark:text-white" />
          <p className="text-sm font-medium text-zinc-500 dark:text-zinc-400">
            Đang kiểm tra phiên đăng nhập...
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
