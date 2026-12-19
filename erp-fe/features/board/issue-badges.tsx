import { Badge } from '@/components/ui/badge';
import { TrendingUp, AlertCircle, FileText, User } from 'lucide-react';
import type { KanbanIssue } from './types';
import { tr } from '@/lib/i18n/runtime';

export const issueTypeBadge = (type: KanbanIssue['type']) => {
  switch (type) {
    case 'EPIC':
      return <Badge className="bg-purple-100 text-purple-800 border-none shadow-none font-bold text-xxxxs py-0 px-1 dark:bg-purple-950/30 dark:text-purple-400">EPIC</Badge>;
    case 'STORY':
      return <Badge className="bg-sky-100 text-sky-800 border-none shadow-none font-bold text-xxxxs py-0 px-1 dark:bg-sky-950/30 dark:text-sky-400">STORY</Badge>;
    case 'TASK':
      return <Badge className="bg-emerald-100 text-emerald-800 border-none shadow-none font-bold text-xxxxs py-0 px-1 dark:bg-emerald-950/30 dark:text-emerald-400">TASK</Badge>;
    case 'BUG':
      return <Badge className="bg-rose-100 text-rose-800 border-none shadow-none font-bold text-xxxxs py-0 px-1 dark:bg-rose-950/30 dark:text-rose-400">BUG</Badge>;
  }
};

export const priorityBadge = (prio: KanbanIssue['priority']) => {
  switch (prio) {
    case 'CRITICAL':
      return <span className="whitespace-nowrap text-xxxxs font-bold text-rose-600 dark:text-rose-400 uppercase tracking-wider flex items-center gap-0.5"><AlertCircle className="h-3 w-3" /> {tr('projects.critical2')}</span>;
    case 'HIGH':
      return <span className="whitespace-nowrap text-xxxxs font-bold text-amber-600 dark:text-amber-400 uppercase tracking-wider flex items-center gap-0.5"><TrendingUp className="h-3 w-3" /> {tr('label.priority.HIGH')}</span>;
    case 'MEDIUM':
      return <span className="whitespace-nowrap text-xxxxs font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wider flex items-center gap-0.5"><FileText className="h-3 w-3" /> {tr('projects.average')}</span>;
    case 'LOW':
    default:
      return <span className="whitespace-nowrap text-xxxxs font-medium text-zinc-400 dark:text-zinc-500 uppercase tracking-wider flex items-center gap-0.5"><User className="h-3 w-3" /> {tr('projects.low2')}</span>;
  }
};

export const statusColumnTitle = (col: KanbanIssue['status']) => {
  switch (col) {
    case 'TODO': return tr('projects.toDo');
    case 'IN_PROGRESS': return tr('projects.inProgress');
    case 'IN_REVIEW': return tr('projects.inTesting');
    case 'DONE': return tr('projects.done');
  }
};
