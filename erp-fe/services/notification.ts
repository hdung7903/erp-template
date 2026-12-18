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
    return apiFetch<NotificationDto[]>('/api/v1/notifications', {
      method: 'GET',
    });
  },

  markAsRead: (id: string) => {
    return apiFetch<NotificationDto>(`/api/v1/notifications/${id}/read`, {
      method: 'PUT',
    });
  },

  markAllAsRead: () => {
    return apiFetch<void>('/api/v1/notifications/read-all', {
      method: 'PUT',
    });
  },
};
