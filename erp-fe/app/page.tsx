'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/use-auth';
import { Spinner } from '@/components/ui/spinner';
import { useI18n } from '@/lib/i18n';

export default function RootPage() {
  const { t } = useI18n();
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading) {
      if (user) {
        router.push('/dashboard');
      } else {
        router.push('/auth/login');
      }
    }
  }, [user, loading, router]);

  return (
    <div className="flex h-screen w-screen items-center justify-center bg-zinc-50 dark:bg-black">
      <div className="flex flex-col items-center gap-4">
        <Spinner className="h-10 w-10 text-zinc-900 dark:text-white" />
        <p className="text-sm font-medium text-zinc-500 dark:text-zinc-400">
          {t('common.authenticatingAndConnectingTo')}
        </p>
      </div>
    </div>
  );
}
