'use client';

import React from 'react';
import { Languages } from 'lucide-react';
import { LOCALES, useI18n, type Locale } from '@/lib/i18n';

const LABELS: Record<Locale, string> = { vi: 'VI', en: 'EN' };

export function LanguageSwitcher({ className = '' }: { className?: string }) {
  const { locale, setLocale, t } = useI18n();
  return (
    <div
      role="group"
      aria-label={t('common.language')}
      className={`flex items-center gap-1 text-xs ${className}`}
    >
      <Languages className="h-3.5 w-3.5 text-zinc-400" aria-hidden />
      {LOCALES.map((l) => (
        <button
          key={l}
          type="button"
          aria-pressed={locale === l}
          onClick={() => setLocale(l)}
          className={`rounded px-1.5 py-0.5 font-semibold ${
            locale === l ? 'bg-zinc-900 text-white dark:bg-white dark:text-zinc-950' : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200'
          }`}
        >
          {LABELS[l]}
        </button>
      ))}
    </div>
  );
}
