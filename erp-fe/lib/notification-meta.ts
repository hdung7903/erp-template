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
    default:
      return null;
  }
}

export const NOTIFICATION_TYPE_LABEL: Record<string, string> = {
  ISSUE: 'Công việc',
  KANBAN: 'Công việc',
  TIMESHEET: 'Timesheet',
  MILESTONE_DUE: 'Thanh toán',
  CONTRACT_EXPIRY: 'Hợp đồng',
  LEAVE: 'Nghỉ phép',
  TICKET: 'Yêu cầu hỗ trợ',
  CHAT: 'Trò chuyện',
};
