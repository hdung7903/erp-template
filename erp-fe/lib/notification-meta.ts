import { lazyLabels } from '@/lib/i18n/runtime';

/** Where a notification should take the user, by its type. */
export function notificationHref(type: string | undefined): string | null {
  switch (type?.toUpperCase()) {
    case 'ISSUE':
    case 'KANBAN':
      return '/issues';
    case 'TIMESHEET':
      return '/timesheet';
    case 'MILESTONE_DUE':
      return '/billing';
    case 'CONTRACT_EXPIRY':
      return '/hrm/contracts';
    case 'LEAVE':
      return '/hrm/leaves';
    case 'TICKET':
      return '/tickets';
    case 'PAYSLIP':
      return '/profile/payslips';
    default:
      return null;
  }
}

export const NOTIFICATION_TYPE_LABEL: Record<string, string> = lazyLabels(
  {
    ISSUE: 'label.notification.work',
    KANBAN: 'label.notification.work',
    MILESTONE_DUE: 'label.notification.payment',
    CONTRACT_EXPIRY: 'label.notification.contract',
    LEAVE: 'label.notification.leave',
    TICKET: 'label.notification.ticket',
    CHAT: 'label.notification.chat',
    PAYSLIP: 'label.notification.payslip',
  },
  { TIMESHEET: 'Timesheet' },
);
