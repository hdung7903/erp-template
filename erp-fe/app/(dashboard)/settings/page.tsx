'use client';

import { useAsyncEffect } from '@/hooks/use-async-effect';
import React, { useState } from 'react';
import { useAuth } from '@/hooks/use-auth';
import { Server, Shield, User } from 'lucide-react';
import { SystemSettingsTab } from '@/features/settings/system-settings-tab';
import { RolesSettingsTab } from '@/features/settings/roles-settings-tab';
import { PersonalSettingsTab } from '@/features/settings/personal-settings-tab';
import { useI18n } from '@/lib/i18n';

export default function SettingsPage() {
  const { t } = useI18n();
  const { currentRole } = useAuth();
  const isAdmin = currentRole === 'ADMIN';

  const [activeTab, setActiveTab] = useState<'PERSONAL' | 'SYSTEM' | 'ROLES'>(
    isAdmin ? 'SYSTEM' : 'PERSONAL'
  );

  // Deep-link: /settings?tab=roles|system|personal
  useAsyncEffect(() => {
    const tab = new URLSearchParams(window.location.search).get('tab');
    if (tab === 'roles' && isAdmin) setActiveTab('ROLES');
    else if (tab === 'system' && isAdmin) setActiveTab('SYSTEM');
    else if (tab === 'personal') setActiveTab('PERSONAL');
  }, [isAdmin]);

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">{t('settings.settings')}</h2>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            {t('settings.customizeYourPersonalExperience')}
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b border-zinc-100 dark:border-zinc-800/80 pb-0.5 animate-in fade-in duration-200">
        {isAdmin && (
          <button
            onClick={() => setActiveTab('SYSTEM')}
            className={`px-4 py-2.5 text-xs font-bold transition-all border-b-2 flex items-center gap-1.5 ${
              activeTab === 'SYSTEM'
                ? 'border-zinc-900 text-zinc-900 dark:border-white dark:text-white font-extrabold'
                : 'border-transparent text-zinc-400 dark:text-zinc-500 hover:text-zinc-600'
            }`}
          >
            <Server className="h-4 w-4" /> {t('common.systemSettings')}
          </button>
        )}
        {isAdmin && (
          <button
            onClick={() => setActiveTab('ROLES')}
            className={`px-4 py-2.5 text-xs font-bold transition-all border-b-2 flex items-center gap-1.5 ${
              activeTab === 'ROLES'
                ? 'border-zinc-900 text-zinc-900 dark:border-white dark:text-white font-extrabold'
                : 'border-transparent text-zinc-400 dark:text-zinc-500 hover:text-zinc-600'
            }`}
          >
            <Shield className="h-4 w-4" /> {t('nav.roles')}
          </button>
        )}
        <button
          onClick={() => setActiveTab('PERSONAL')}
          className={`px-4 py-2.5 text-xs font-bold transition-all border-b-2 flex items-center gap-1.5 ${
            activeTab === 'PERSONAL'
              ? 'border-zinc-900 text-zinc-900 dark:border-white dark:text-white font-extrabold'
              : 'border-transparent text-zinc-400 dark:text-zinc-500 hover:text-zinc-600'
          }`}
        >
          <User className="h-4 w-4" /> {t('settings.personalPreferences')}
        </button>
      </div>

      {activeTab === 'SYSTEM' && isAdmin && <SystemSettingsTab />}
      {activeTab === 'ROLES' && isAdmin && <RolesSettingsTab />}
      {activeTab === 'PERSONAL' && <PersonalSettingsTab />}
    </div>
  );
}
