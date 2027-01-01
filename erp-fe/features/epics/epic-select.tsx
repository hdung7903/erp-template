'use client';

import { useQuery } from '@tanstack/react-query';
import { queryKeys } from '@/lib/query-keys';
import { epicService } from '@/services/epic';
import { useI18n } from '@/lib/i18n';

interface EpicSelectProps {
  id?: string;
  projectId: string | undefined;
  /** Selected epic id, or '' for none. */
  value: string;
  onChange: (epicId: string) => void;
  disabled?: boolean;
  className?: string;
}

/** Native select listing a project's epics, with an explicit "no epic" option. */
export function EpicSelect({ id, projectId, value, onChange, disabled, className }: EpicSelectProps) {
  const { t } = useI18n();
  const { data: epics = [] } = useQuery({
    queryKey: queryKeys.projects.epicsById(projectId ?? ''),
    queryFn: () => epicService.list(projectId!),
    enabled: !!projectId,
  });
  return (
    <select
      id={id}
      aria-label={t('epics.field')}
      className={className ?? 'w-full h-9 rounded-md border border-input bg-transparent px-3 text-sm dark:bg-zinc-950'}
      value={value}
      disabled={disabled}
      onChange={(e) => onChange(e.target.value)}
    >
      <option value="">{t('epics.none')}</option>
      {epics.map((e) => (
        <option key={e.id} value={e.id}>
          {e.epicKey} · {e.name}
        </option>
      ))}
    </select>
  );
}
