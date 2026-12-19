'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Sparkles, X } from 'lucide-react';
import { useAuth } from '@/hooks/use-auth';
import { useI18n } from '@/lib/i18n';
import type { MessageKey } from '@/lib/i18n/messages';

const SHOW_DEMO = process.env.NEXT_PUBLIC_DEMO_LOGIN !== 'false';
const DISMISS_KEY = 'erp_demo_banner_dismissed';

interface TourStep {
  labelKey: MessageKey;
  href: string;
}

const TOURS: Record<string, { title: string; steps: TourStep[] }> = {
  'admin@hdung7903.id.vn': {
    title: 'Admin',
    steps: [
      { labelKey: 'demo.admin.roles', href: '/settings' },
      { labelKey: 'demo.admin.hrm', href: '/hrm/employees' },
      { labelKey: 'demo.admin.health', href: '/dashboard' },
    ],
  },
  'pm@hdung7903.id.vn': {
    title: 'Project Manager',
    steps: [
      { labelKey: 'demo.pm.health', href: '/dashboard' },
      { labelKey: 'demo.pm.resources', href: '/resources' },
      { labelKey: 'demo.pm.billing', href: '/billing' },
      { labelKey: 'demo.pm.timesheet', href: '/timesheet' },
    ],
  },
  'dev@hdung7903.id.vn': {
    title: 'Developer',
    steps: [
      { labelKey: 'demo.dev.mine', href: '/dashboard' },
      { labelKey: 'demo.dev.issues', href: '/issues' },
      { labelKey: 'demo.dev.timesheet', href: '/timesheet' },
    ],
  },
  'hr@hdung7903.id.vn': {
    title: 'HR',
    steps: [
      { labelKey: 'demo.hr.employees', href: '/hrm/employees' },
      { labelKey: 'demo.hr.calendar', href: '/calendar' },
    ],
  },
};

/** Shown only on the public demo, for the four built-in demo accounts. */
export function DemoBanner() {
  const { user } = useAuth();
  const { t } = useI18n();
  const [dismissed, setDismissed] = useState(
    () => typeof window !== 'undefined' && sessionStorage.getItem(DISMISS_KEY) === '1',
  );

  const tour = user ? TOURS[user.email] : undefined;
  if (!SHOW_DEMO || !tour || dismissed) return null;

  return (
    <div className="flex items-center gap-3 border-b bg-amber-50 px-4 py-2 text-xs text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
      <Sparkles className="h-3.5 w-3.5 shrink-0" />
      <span className="font-semibold">Demo · {tour.title}</span>
      <span className="hidden sm:inline">{t('demo.dataReset')}</span>
      <nav className="flex flex-wrap items-center gap-x-3 gap-y-1">
        {tour.steps.map((s, i) => (
          <Link key={s.href + s.labelKey} href={s.href} className="underline underline-offset-2 hover:no-underline">
            {i + 1}. {t(s.labelKey)}
          </Link>
        ))}
      </nav>
      <button
        type="button"
        aria-label={t('common.close')}
        className="ml-auto rounded p-1 hover:bg-amber-100 dark:hover:bg-amber-900/50"
        onClick={() => {
          sessionStorage.setItem(DISMISS_KEY, '1');
          setDismissed(true);
        }}
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
