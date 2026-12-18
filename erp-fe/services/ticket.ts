'use client';

import { apiFetch } from '@/lib/api-client';

export interface PageResponse<T> {
  content: T[];
  totalPages: number;
  totalElements: number;
  size: number;
  number: number;
}

export interface TicketCommentDto {
  id: string;
  senderName: string;
  senderEmail: string;
  content: string;
  createdAt: string; // ISO DateTime
}

export interface TicketTimelineDto {
  id: string;
  title: string;
  description?: string;
  status: string;
  createdAt: string; // ISO DateTime
}

export interface TicketDto {
  id: string;
  title: string;
  description?: string;
  category: 'HARDWARE' | 'SOFTWARE' | 'ACCESS_REQUEST' | 'ACCOUNT_REQUEST' | 'EQUIPMENT' | 'OTHER' | 'CLIENT_REQUEST';
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
  status: 'NEW' | 'IN_PROGRESS' | 'RESOLVED' | 'CLOSED';
  issueId?: string;
  issueKey?: string;
  clientId?: string;
  creatorName: string;
  creatorEmail: string;
  assigneeName?: string;
  assigneeEmail?: string;
  createdAt: string; // ISO DateTime
  updatedAt: string; // ISO DateTime

  // Account Request details
  accountAction?: 'CREATE' | 'LOCK';
  targetFullName?: string;
  targetEmail?: string;
  targetRole?: string;
  targetSystemRole?: string;
  targetLevel?: string;
  targetUserId?: string;
  fileUrl?: string;
  fileName?: string;

  comments: TicketCommentDto[];
  timeline: TicketTimelineDto[];
}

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
