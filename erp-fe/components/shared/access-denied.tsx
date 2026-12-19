'use client';

import { ShieldAlert } from 'lucide-react';
import { useI18n } from '@/lib/i18n';

/** Shown instead of a page whose data the current role may not see (direct URL access). */
export function AccessDenied({ what }: { what?: string }) {
  const { t } = useI18n();
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-24 text-center">
      <ShieldAlert className="h-10 w-10 text-zinc-400" />
      <h2 className="text-lg font-semibold">{t('common.noPermissionToView', { what: what ?? t('common.thisPage') })}</h2>
      <p className="max-w-sm text-sm text-muted-foreground">
        {t('common.yourAccountHasNot')}
      </p>
    </div>
  );
}
