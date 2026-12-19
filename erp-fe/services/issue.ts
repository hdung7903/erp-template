'use client';

import { apiFetch } from '@/lib/api-client';

export interface IssueCommentDto {
  id: string;
  senderName: string;
  senderEmail: string;
  senderAvatar?: string;
  content: string;
  createdAt: string;
  mentions?: { userId: string; handle: string; fullName: string }[];
}

export interface IssueAttachmentDto {
  id: string;
  issueId: string;
  fileName: string;
  contentType?: string;
  sizeBytes: number;
  uploaderId: string;
  uploaderName: string;
  createdAt: string;
}

export const issueAttachmentService = {
  list: (issueId: string) =>
    apiFetch<IssueAttachmentDto[]>(`/api/v1/issues/${issueId}/attachments`, { method: 'GET', showErrorToast: false }),
  upload: (issueId: string, file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    return apiFetch<IssueAttachmentDto>(`/api/v1/issues/${issueId}/attachments`, { method: 'POST', body: formData });
  },
  remove: (attachmentId: string) =>
    apiFetch<void>(`/api/v1/issues/attachments/${attachmentId}`, { method: 'DELETE' }),
};

export interface IssueDto {
  id: string;
  projectId: string;
  projectKey: string;
  sprintId?: string;
  sprintName?: string;
  issueKey: string;
  title: string;
  description?: string;
  issueType: 'EPIC' | 'STORY' | 'TASK' | 'BUG';
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  status: 'TODO' | 'IN_PROGRESS' | 'IN_REVIEW' | 'DONE';
  storyPoints?: number;
  dueDate?: string;
  estimatedHours?: number;
  actualHours?: number;
  
  reporterName: string;
  reporterEmail: string;
  
  assigneeId?: string;
  assigneeName?: string;
  assigneeEmail?: string;
  assigneeAvatar?: string;
  
  parentId?: string;
  parentKey?: string;
  rankValue?: number;
  subtaskCount?: number;
  
  createdAt: string;
  updatedAt: string;
  
  comments: IssueCommentDto[];
}

export interface CreateIssueRequest {
  projectId: string;
  sprintId?: string;
  /** Create in the product backlog rather than the running sprint */
  backlog?: boolean;
  title: string;
  description?: string;
  issueType: string;
  priority?: string;
  storyPoints?: number;
  dueDate?: string;
  estimatedHours?: number;
  assigneeId?: string;
  parentId?: string;
}

export interface UpdateIssueRequest {
  title?: string;
  description?: string;
  issueType?: IssueDto['issueType'];
  priority?: IssueDto['priority'];
  storyPoints?: number;
  dueDate?: string;
  estimatedHours?: number;
  assigneeId?: string;
  clearAssignee?: boolean;
  sprintId?: string;
  /** Move the issue back to the product backlog */
  clearSprint?: boolean;
}

export interface IssueSearchParams {
  q?: string;
  projectId?: string;
  status?: string;
  type?: string;
  priority?: string;
  assigneeId?: string;
  page?: number;
  size?: number;
}

export interface IssueSearchResult {
  content: IssueDto[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}

export const issueService = {
  rankIssue: (id: string, beforeId?: string) =>
    apiFetch<IssueDto>(`/api/v1/issues/${id}/rank`, { method: 'PUT', body: JSON.stringify({ beforeId: beforeId ?? null }) }),

  getSubtasks: (id: string) => apiFetch<IssueDto[]>(`/api/v1/issues/${id}/subtasks`, { method: 'GET', showErrorToast: false }),

  searchIssues: (params: IssueSearchParams) => {
    return apiFetch<IssueSearchResult>('/api/v1/issues/search', { method: 'GET', params: { ...params } });
  },

  createIssue: (request: CreateIssueRequest) => {
    return apiFetch<IssueDto>('/api/v1/issues', {
      method: 'POST',
      body: JSON.stringify(request),
    });
  },

  getIssuesByProject: (projectId: string, sprintId?: string, status?: string, issueType?: string) => {
    return apiFetch<IssueDto[]>(`/api/v1/issues/project/${projectId}`, {
      method: 'GET',
      params: { sprintId, status, issueType },
    });
  },

  getIssuesByProjectKey: (key: string) => {
    return apiFetch<IssueDto[]>(`/api/v1/issues/project/key/${key}`, {
      method: 'GET',
    });
  },

  getIssueDetail: (id: string) => {
    return apiFetch<IssueDto>(`/api/v1/issues/${id}`, {
      method: 'GET',
    });
  },

  updateIssueStatus: (id: string, status: string) => {
    return apiFetch<IssueDto>(`/api/v1/issues/${id}/status`, {
      method: 'PUT',
      body: JSON.stringify({ status }),
    });
  },

  updateIssue: (id: string, request: UpdateIssueRequest) => {
    return apiFetch<IssueDto>(`/api/v1/issues/${id}`, {
      method: 'PUT',
      body: JSON.stringify(request),
    });
  },

  deleteIssue: (id: string) => {
    return apiFetch<void>(`/api/v1/issues/${id}`, { method: 'DELETE' });
  },

  addComment: (id: string, content: string) => {
    return apiFetch<IssueCommentDto>(`/api/v1/issues/${id}/comments`, {
      method: 'POST',
      body: JSON.stringify({ content }),
    });
  },
};

export interface IssueLinkDto {
  id: string;
  linkType: 'COMMIT' | 'PULL_REQUEST';
  ref: string;
  title?: string;
  url?: string;
  author?: string;
  state?: 'OPEN' | 'MERGED' | 'CLOSED' | null;
  updatedAt: string;
}

export const issueLinkService = {
  getLinks: (issueId: string) => apiFetch<IssueLinkDto[]>(`/api/v1/issues/${issueId}/links`, { method: 'GET', showErrorToast: false }),
};

export type RelationType = 'BLOCKS' | 'BLOCKED_BY' | 'RELATES';

export interface IssueRelationDto {
  id: string;
  type: RelationType;
  issueId: string;
  issueKey: string;
  title: string;
  status: string;
}

export const issueRelationService = {
  list: (issueId: string) =>
    apiFetch<IssueRelationDto[]>(`/api/v1/issues/${issueId}/relations`, { method: 'GET', showErrorToast: false }),
  add: (issueId: string, targetIssueId: string, type: RelationType) =>
    apiFetch<IssueRelationDto>(`/api/v1/issues/${issueId}/relations`, {
      method: 'POST',
      body: JSON.stringify({ targetIssueId, type }),
    }),
  remove: (relationId: string) =>
    apiFetch<void>(`/api/v1/issues/relations/${relationId}`, { method: 'DELETE' }),
};
