'use client';

import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { LineChart as LineChartIcon } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, Legend, ResponsiveContainer } from 'recharts';
import { BurndownResponse } from '@/services/project';
import { useI18n } from '@/lib/i18n';

interface BurndownDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  burndown: BurndownResponse | null;
  isLoading: boolean;
}

export function BurndownDialog({ open, onOpenChange, burndown, isLoading: isLoadingBurndown }: BurndownDialogProps) {
  const { t } = useI18n();
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-3xl rounded-2xl dark:border-zinc-800 dark:bg-zinc-950">
        <DialogHeader>
          <DialogTitle className="text-base font-bold text-zinc-900 dark:text-zinc-50 flex items-center gap-2">
            <LineChartIcon className="h-5 w-5 text-indigo-500" />
            {t('projects.burndownTitle', { sprint: burndown ? `— ${burndown.sprintName}` : '' }).trim()}
          </DialogTitle>
          <DialogDescription className="text-xs text-zinc-400">
            {t('projects.burndownDesc', { total: burndown?.totalPoints ?? 0 })}
          </DialogDescription>
        </DialogHeader>
        <div className="h-80 w-full">
          {isLoadingBurndown ? (
            <div className="h-full flex items-center justify-center text-xs text-zinc-400">{t('projects.loadingData')}</div>
          ) : burndown && burndown.points.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={burndown.points} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#3f3f46" opacity={0.2} />
                <XAxis dataKey="label" tick={{ fontSize: 11 }} stroke="#a1a1aa" />
                <YAxis tick={{ fontSize: 11 }} stroke="#a1a1aa" allowDecimals={false} />
                <RechartsTooltip
                  contentStyle={{ backgroundColor: '#18181b', border: '1px solid #3f3f46', borderRadius: 12, fontSize: 12 }}
                  labelStyle={{ color: '#e4e4e7' }}
                />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Line type="monotone" dataKey="ideal" name={t('projects.ideal')} stroke="#a1a1aa" strokeDasharray="5 5" dot={false} />
                <Line type="monotone" dataKey="actual" name={t('projects.actual')} stroke="#6366f1" strokeWidth={2} connectNulls dot={{ r: 2 }} />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-full flex items-center justify-center text-xs text-zinc-400">{t('projects.noStoryPointData')}</div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
