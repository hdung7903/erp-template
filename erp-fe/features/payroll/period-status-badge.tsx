'use client';

import { cn } from '@/lib/utils';
import { useI18n } from '@/lib/i18n';
import { STATUS_CLASS, STATUS_KEY, type PeriodStatus } from '@/lib/payroll';

export function PeriodStatusBadge({ status, className }: { status: PeriodStatus; className?: string }) {
  const { t } = useI18n();
  return (
    <span
      data-testid="period-status"
      className={cn('inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium', STATUS_CLASS[status], className)}
    >
      {t(STATUS_KEY[status])}
    </span>
  );
}
