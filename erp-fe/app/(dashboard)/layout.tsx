'use client';

import React, { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/use-auth';
import { AppShell } from '@/components/layout/app-shell';
import { Spinner } from '@/components/ui/spinner';

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !user) {
      router.push('/auth/login');
    }
  }, [user, loading, router]);

  if (loading) {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-zinc-50 dark:bg-black">
        <div className="flex flex-col items-center gap-4">
          <Spinner className="h-10 w-10 text-zinc-900 dark:text-white" />
          <p className="text-sm font-medium text-zinc-500 dark:text-zinc-400">
            Đang tải dữ liệu ...
          </p>
        </div>
      </div>
    );
  }

  if (!user) {
    return null; // will redirect in useEffect
  }

  return <AppShell>{children}</AppShell>;
}
