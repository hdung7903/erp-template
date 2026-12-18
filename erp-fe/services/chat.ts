'use client';

import { apiFetch } from '@/lib/api-client';

export interface ChatMessageDto {
  id: string;
  channelId?: string;
  content: string;
  messageType: string;
  fileUrl?: string;
  senderId: string;
  senderName: string;
  senderAvatar?: string;
  createdAt: string;
}

export interface ChatChannelDto {
  id: string;
  name: string;
  isPrivate: boolean;
  projectId?: string;
  projectKey?: string;
}

export const chatService = {
  getChannels: () => {
    return apiFetch<ChatChannelDto[]>('/api/v1/chat/channels', {
      method: 'GET',
    });
  },

  getChannelMessages: (channelId: string) => {
    return apiFetch<ChatMessageDto[]>(`/api/v1/chat/channels/${channelId}/messages`, {
      method: 'GET',
    });
  },

  getDirectMessages: (targetUserId: string) => {
    return apiFetch<ChatMessageDto[]>(`/api/v1/chat/dms/${targetUserId}/messages`, {
      method: 'GET',
    });
  },
};

export interface ChatMemberDto {
  userId: string;
  fullName: string;
  role?: string | null;
}

export const chatMemberService = {
  getDirectory: () =>
    apiFetch<ChatMemberDto[]>('/api/v1/chat/directory', { method: 'GET', showErrorToast: false }),
  getChannelMembers: (channelId: string) =>
    apiFetch<ChatMemberDto[]>(`/api/v1/chat/channels/${channelId}/members`, { method: 'GET', showErrorToast: false }),
};

export const chatPresenceService = {
  getOnlineUserIds: () => apiFetch<string[]>('/api/v1/chat/presence', { method: 'GET', showErrorToast: false }),
};
