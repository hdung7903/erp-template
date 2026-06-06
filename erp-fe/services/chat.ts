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
    return apiFetch<ChatChannelDto[]>('/api/chat/channels', {
      method: 'GET',
    });
  },

  getChannelMessages: (channelId: string) => {
    return apiFetch<ChatMessageDto[]>(`/api/chat/channels/${channelId}/messages`, {
      method: 'GET',
    });
  },

  getDirectMessages: (targetUserId: string) => {
    return apiFetch<ChatMessageDto[]>(`/api/chat/dms/${targetUserId}/messages`, {
      method: 'GET',
    });
  },
};
