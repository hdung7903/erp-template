'use client';

import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { NativeSelect } from '@/components/ui/native-select';
import { Settings2, X } from 'lucide-react';
import { useI18n } from '@/lib/i18n';
import {
  ISSUE_TYPES,
  PRIORITIES,
  UNASSIGNED,
  EMPTY_FILTERS,
  hasActiveFilters,
  type BoardFilters,
  type Swimlane,
} from './board-filters';

interface Props {
  filters: BoardFilters;
  onFiltersChange: (f: BoardFilters) => void;
  lanes: Swimlane;
  onLanesChange: (l: Swimlane) => void;
  assignees: { id: string; name: string }[];
  /** Show the WIP-limit settings button (the dialog itself enforces permissions on save). */
  onEditWip?: () => void;
}

export function BoardFilterBar({ filters, onFiltersChange, lanes, onLanesChange, assignees, onEditWip }: Props) {
  const { t } = useI18n();
  const set = (patch: Partial<BoardFilters>) => onFiltersChange({ ...filters, ...patch });
  return (
    <div data-testid="board-filters" className="flex flex-wrap items-center gap-2">
      <Input
        type="search"
        aria-label={t('board.search')}
        placeholder={t('board.search')}
        value={filters.q}
        onChange={(e) => set({ q: e.target.value })}
        className="h-8 w-48 rounded-xl text-xs"
      />
      <Button
        type="button"
        size="sm"
        variant={filters.mine ? 'default' : 'outline'}
        aria-pressed={filters.mine}
        onClick={() => set({ mine: !filters.mine })}
        className="h-8 rounded-xl text-xs"
      >
        {t('board.onlyMine')}
      </Button>
      <NativeSelect size="sm" aria-label={t('board.assignee')} value={filters.assignee} onChange={(e) => set({ assignee: e.target.value })}>
        <option value="">{t('board.assignee')}: {t('common.all')}</option>
        <option value={UNASSIGNED}>{t('common.unassigned')}</option>
        {assignees.map((a) => (
          <option key={a.id} value={a.id}>{a.name}</option>
        ))}
      </NativeSelect>
      <NativeSelect size="sm" aria-label={t('board.type')} value={filters.type} onChange={(e) => set({ type: e.target.value as BoardFilters['type'] })}>
        <option value="">{t('board.type')}: {t('common.all')}</option>
        {ISSUE_TYPES.map((x) => (
          <option key={x} value={x}>{x}</option>
        ))}
      </NativeSelect>
      <NativeSelect size="sm" aria-label={t('board.priority')} value={filters.priority} onChange={(e) => set({ priority: e.target.value as BoardFilters['priority'] })}>
        <option value="">{t('board.priority')}: {t('common.all')}</option>
        {PRIORITIES.map((x) => (
          <option key={x} value={x}>{t(`label.priority.${x}`)}</option>
        ))}
      </NativeSelect>
      <NativeSelect size="sm" aria-label={t('board.swimlanes')} value={lanes} onChange={(e) => onLanesChange(e.target.value as Swimlane)}>
        <option value="none">{t('board.swimlanes')}: {t('board.laneNone')}</option>
        <option value="assignee">{t('board.swimlanes')}: {t('board.laneAssignee')}</option>
        <option value="priority">{t('board.swimlanes')}: {t('board.lanePriority')}</option>
      </NativeSelect>
      {hasActiveFilters(filters) && (
        <Button type="button" size="sm" variant="ghost" onClick={() => onFiltersChange(EMPTY_FILTERS)} className="h-8 gap-1 text-xs">
          <X className="h-3 w-3" /> {t('board.clear')}
        </Button>
      )}
      {onEditWip && (
        <Button type="button" size="sm" variant="outline" onClick={onEditWip} className="ml-auto h-8 gap-1 rounded-xl text-xs">
          <Settings2 className="h-3.5 w-3.5" /> {t('board.wipLimits')}
        </Button>
      )}
    </div>
  );
}
