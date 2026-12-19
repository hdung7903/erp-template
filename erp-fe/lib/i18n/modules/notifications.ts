/** notifications module messages. `vi` is the source of truth; `en` must mirror its keys. */
export const notificationsVi = {
  'notifications.unreadNotifications': '{unread} thông báo chưa đọc',
  'notifications.youHaveReadAll': 'Bạn đã đọc hết thông báo.',
  'notifications.unreadOnly': 'Chỉ chưa đọc',
  'notifications.markAllAsRead': 'Đánh dấu đã đọc hết',
  'notifications.noUnreadNotifications': 'Không có thông báo chưa đọc.',
  'notifications.noNotificationsYet': 'Chưa có thông báo nào.',
  'notifications.read': 'Đã đọc',
  'notifications.unread': 'Chưa đọc',
} as const;

export const notificationsEn: Record<keyof typeof notificationsVi, string> = {
  'notifications.unreadNotifications': '{unread} unread notifications',
  'notifications.youHaveReadAll': 'You have read all notifications.',
  'notifications.unreadOnly': 'Unread only',
  'notifications.markAllAsRead': 'Mark all as read',
  'notifications.noUnreadNotifications': 'No unread notifications.',
  'notifications.noNotificationsYet': 'No notifications yet.',
  'notifications.read': 'Read',
  'notifications.unread': 'Unread',
};
