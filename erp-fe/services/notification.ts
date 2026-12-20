'use client';

import { apiFetch } from '@/lib/api-client';
import type { Require, Schemas } from '@/types/api';

export type NotificationDto = Require<
  Schemas['NotificationDto'],
  'id' | 'userId' | 'title' | 'content' | 'notificationType' | 'isRead' | 'createdAt'
>;

export type NotificationPreferenceDto = Require<Schemas['NotificationPreferenceDto'], 'emailEnabled' | 'emailAvailable'>;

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

  getPreference: () => {
    return apiFetch<NotificationPreferenceDto>('/api/v1/notifications/preferences', {
      method: 'GET',
    });
  },

  updatePreference: (emailEnabled: boolean) => {
    return apiFetch<NotificationPreferenceDto>('/api/v1/notifications/preferences', {
      method: 'PUT',
      body: JSON.stringify({ emailEnabled }),
    });
  },
};
