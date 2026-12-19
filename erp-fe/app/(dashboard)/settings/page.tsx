'use client';

import { useAsyncEffect } from '@/hooks/use-async-effect';
import React, { useState } from 'react';
import { useAuth } from '@/hooks/use-auth';
import { ScrollText, Server, Shield, User } from 'lucide-react';
import { SystemSettingsTab } from '@/features/settings/system-settings-tab';
import { RolesSettingsTab } from '@/features/settings/roles-settings-tab';
import { AuditLogTab } from '@/features/settings/audit-log-tab';
import { PersonalSettingsTab } from '@/features/settings/personal-settings-tab';

export default function SettingsPage() {
  const { currentRole } = useAuth();
  const isAdmin = currentRole === 'ADMIN';

  const [activeTab, setActiveTab] = useState<'PERSONAL' | 'SYSTEM' | 'ROLES' | 'AUDIT'>(
    isAdmin ? 'SYSTEM' : 'PERSONAL'
  );

  // Deep-link: /settings?tab=roles|system|personal
  useAsyncEffect(() => {
    const tab = new URLSearchParams(window.location.search).get('tab');
    if (tab === 'roles' && isAdmin) setActiveTab('ROLES');
    else if (tab === 'system' && isAdmin) setActiveTab('SYSTEM');
    else if (tab === 'audit' && isAdmin) setActiveTab('AUDIT');
    else if (tab === 'personal') setActiveTab('PERSONAL');
  }, [isAdmin]);

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">Thiết lập</h2>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            Tùy biến trải nghiệm cá nhân của bạn hoặc cấu hình các tham số vận hành, vai trò của hệ thống doanh nghiệp.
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
            <Server className="h-4 w-4" /> Thiết lập hệ thống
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
            <Shield className="h-4 w-4" /> Vai trò & Phân quyền
          </button>
        )}
        {isAdmin && (
          <button
            onClick={() => setActiveTab('AUDIT')}
            className={`px-4 py-2.5 text-xs font-bold transition-all border-b-2 flex items-center gap-1.5 ${
              activeTab === 'AUDIT'
                ? 'border-zinc-900 text-zinc-900 dark:border-white dark:text-white font-extrabold'
                : 'border-transparent text-zinc-400 dark:text-zinc-500 hover:text-zinc-600'
            }`}
          >
            <ScrollText className="h-4 w-4" /> Nhật ký hoạt động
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
          <User className="h-4 w-4" /> Tùy chọn cá nhân
        </button>
      </div>

      {activeTab === 'SYSTEM' && isAdmin && <SystemSettingsTab />}
      {activeTab === 'ROLES' && isAdmin && <RolesSettingsTab />}
      {activeTab === 'AUDIT' && isAdmin && <AuditLogTab />}
      {activeTab === 'PERSONAL' && <PersonalSettingsTab />}
    </div>
  );
}
