'use client';

import { apiFetch } from '@/lib/api-client';

export interface NotificationDto {
  id: string;
  userId: string;
  title: string;
  content: string;
  notificationType: string;
  isRead: boolean;
  referenceId?: string;
  createdAt: string;
}

export const notificationService = {
  getNotifications: () => {
    return apiFetch<NotificationDto[]>('/api/notifications', {
      method: 'GET',
    });
  },

  markAsRead: (id: string) => {
    return apiFetch<NotificationDto>(`/api/notifications/${id}/read`, {
      method: 'PUT',
    });
  },

  markAllAsRead: () => {
    return apiFetch<void>('/api/notifications/read-all', {
      method: 'PUT',
    });
  },
};
