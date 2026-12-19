import { lazyLabels } from '@/lib/i18n/runtime';

/** Localized (vi/en) display labels for backend enum values. Keep raw enums out of the UI. */
export const STATUS_LABEL: Record<string, string> = lazyLabels(
  {
    TODO: 'label.status.TODO',
    IN_PROGRESS: 'label.status.IN_PROGRESS',
    IN_REVIEW: 'label.status.IN_REVIEW',
    DONE: 'label.status.DONE',
  },
  { BACKLOG: 'Backlog' },
);

export const TYPE_LABEL: Record<string, string> = {
  EPIC: 'Epic',
  STORY: 'Story',
  TASK: 'Task',
  BUG: 'Bug',
};

export const PRIORITY_LABEL: Record<string, string> = lazyLabels({
  LOW: 'label.priority.LOW',
  MEDIUM: 'label.priority.MEDIUM',
  HIGH: 'label.priority.HIGH',
  CRITICAL: 'label.priority.CRITICAL',
});

export const SYSTEM_ROLE_LABEL: Record<string, string> = lazyLabels({
  ADMIN: 'role.ADMIN',
  HR_MANAGER: 'role.HR_MANAGER',
  PROJECT_MANAGER: 'role.PROJECT_MANAGER',
  DEVELOPER: 'role.DEVELOPER',
});

export const PROJECT_ROLE_LABEL: Record<string, string> = lazyLabels(
  { DEVELOPER: 'label.projectRole.DEVELOPER', DESIGNER: 'label.projectRole.DESIGNER' },
  { PRODUCT_OWNER: 'Product Owner', SCRUM_MASTER: 'Scrum Master', QA: 'QA', BA: 'Business Analyst' },
);

export const label = (map: Record<string, string>, key: string | null | undefined) =>
  (key && map[key]) || key || '—';

export const AUDIT_ACTION_LABEL: Record<string, string> = lazyLabels({
  CREATE: 'label.audit.action.CREATE',
  UPDATE: 'label.audit.action.UPDATE',
  DELETE: 'label.audit.action.DELETE',
});

export const AUDIT_ENTITY_LABEL: Record<string, string> = lazyLabels(
  {
    Issue: 'label.audit.entity.Issue',
    Project: 'label.audit.entity.Project',
    Ticket: 'label.audit.entity.Ticket',
    User: 'label.audit.entity.User',
    LeaveRequest: 'label.audit.entity.LeaveRequest',
    Contract: 'label.audit.entity.Contract',
    ClientContract: 'label.audit.entity.ClientContract',
    TimesheetSubmission: 'label.audit.entity.TimesheetSubmission',
  },
  { Sprint: 'Sprint' },
);
