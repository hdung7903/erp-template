'use client';

import { Lock } from 'lucide-react';
import { useDemoLockdown } from '@/hooks/use-demo-lockdown';
import { useI18n } from '@/lib/i18n';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';

/** Small badge explaining that some features are switched off on the public demo. */
export function DemoLockdownBadge({ className = '' }: { className?: string }) {
  const { locked } = useDemoLockdown();
  const { t } = useI18n();
  if (!locked) return null;
  return (
    <Tooltip>
      <TooltipTrigger
        data-testid="demo-lockdown-badge"
        className={`inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-300 ${className}`}
      >
        <Lock className="h-3 w-3" /> {t('lockdown.badge')}
      </TooltipTrigger>
      <TooltipContent className="max-w-xs text-xs">{t('lockdown.tooltip')}</TooltipContent>
    </Tooltip>
  );
}
