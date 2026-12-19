'use client';

import { apiFetch } from '@/lib/api-client';
import type { Require, Schemas } from '@/types/api';

export interface PageResponse<T> {
  content: T[];
  totalPages: number;
  totalElements: number;
  size: number;
  number: number;
}

export type TicketCommentDto = Require<Schemas['TicketCommentDto'], 'id' | 'senderName' | 'senderEmail' | 'content' | 'createdAt'>;

export type TicketTimelineDto = Require<Schemas['TicketTimelineDto'], 'id' | 'title' | 'status' | 'createdAt'>;

export type TicketDto = Omit<
  Require<Schemas['TicketDto'], 'id' | 'title' | 'category' | 'priority' | 'status' | 'creatorName' | 'creatorEmail' | 'createdAt' | 'updatedAt'>,
  'category' | 'priority' | 'status' | 'accountAction' | 'comments' | 'timeline'
> & {
  category: 'HARDWARE' | 'SOFTWARE' | 'ACCESS_REQUEST' | 'ACCOUNT_REQUEST' | 'EQUIPMENT' | 'OTHER' | 'CLIENT_REQUEST';
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
  status: 'NEW' | 'IN_PROGRESS' | 'RESOLVED' | 'CLOSED';
  accountAction?: 'CREATE' | 'LOCK';
  comments: TicketCommentDto[];
  timeline: TicketTimelineDto[];
};

export interface CreateTicketRequest {
  title: string;
  description?: string;
  category: string;
  priority?: string;
  accountAction?: string;
  targetFullName?: string;
  targetEmail?: string;
  targetRole?: string;
  targetSystemRole?: string;
  targetLevel?: string;
  targetUserId?: string;
  fileUrl?: string;
  fileName?: string;
}

export interface UpdateTicketStatusRequest {
  status: string;
  assigneeId?: string;
  comment?: string;
}

export const ticketService = {
  convertToIssue: (id: string, projectId: string, issueType = 'TASK') =>
    apiFetch<TicketDto>(`/api/v1/tickets/${id}/convert-to-issue`, {
      method: 'POST',
      body: JSON.stringify({ projectId, issueType }),
    }),

  createTicket: (request: CreateTicketRequest) => {
    return apiFetch<TicketDto>('/api/v1/tickets', {
      method: 'POST',
      body: JSON.stringify(request),
    });
  },

  getTickets: (status?: string, category?: string, page: number = 0, size: number = 10) => {
    return apiFetch<PageResponse<TicketDto>>('/api/v1/tickets', {
      method: 'GET',
      params: { status, category, page, size },
    });
  },

  getTicketDetail: (id: string) => {
    return apiFetch<TicketDto>(`/api/v1/tickets/${id}`, {
      method: 'GET',
    });
  },

  updateTicketStatus: (id: string, request: UpdateTicketStatusRequest) => {
    return apiFetch<TicketDto>(`/api/v1/tickets/${id}/status`, {
      method: 'PUT',
      body: JSON.stringify(request),
    });
  },

  addComment: (id: string, content: string) => {
    return apiFetch<TicketCommentDto>(`/api/v1/tickets/${id}/comments`, {
      method: 'POST',
      body: JSON.stringify({ content }),
    });
  },

  uploadFile: (file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    return apiFetch<{ fileUrl: string; fileName: string }>('/api/v1/tickets/upload', {
      method: 'POST',
      body: formData,
    });
  },
};
