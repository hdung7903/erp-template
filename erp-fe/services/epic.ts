'use client';

import { apiFetch } from '@/lib/api-client';
import type { Require, Schemas } from '@/types/api';

export type EpicStatus = 'OPEN' | 'IN_PROGRESS' | 'DONE';

export type EpicDto = Omit<
  Require<
    Schemas['EpicDto'],
    | 'id' | 'projectId' | 'projectKey' | 'epicKey' | 'name' | 'colour' | 'status'
    | 'issueCount' | 'doneIssueCount' | 'storyPoints' | 'doneStoryPoints'
  >,
  'status'
> & { status: EpicStatus };

export interface CreateEpicRequest {
  name: string;
  description?: string;
  /** #RRGGBB */
  colour?: string;
}

export interface UpdateEpicRequest {
  name?: string;
  description?: string;
  colour?: string;
  status?: EpicStatus;
}

export const epicService = {
  list: (projectId: string) => apiFetch<EpicDto[]>(`/api/v1/projects/${projectId}/epics`, { method: 'GET' }),
  create: (projectId: string, r: CreateEpicRequest) =>
    apiFetch<EpicDto>(`/api/v1/projects/${projectId}/epics`, { method: 'POST', body: JSON.stringify(r) }),
  update: (id: string, r: UpdateEpicRequest) =>
    apiFetch<EpicDto>(`/api/v1/epics/${id}`, { method: 'PUT', body: JSON.stringify(r) }),
  remove: (id: string) => apiFetch<void>(`/api/v1/epics/${id}`, { method: 'DELETE' }),
  assignIssues: (id: string, issueIds: string[]) =>
    apiFetch<EpicDto>(`/api/v1/epics/${id}/issues`, { method: 'POST', body: JSON.stringify(issueIds) }),
  unassignIssue: (id: string, issueId: string) =>
    apiFetch<EpicDto>(`/api/v1/epics/${id}/issues/${issueId}`, { method: 'DELETE' }),
};
