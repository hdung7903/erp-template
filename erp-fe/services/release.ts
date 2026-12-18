'use client';

import { apiFetch } from '@/lib/api-client';

export interface ReleaseIssueRef {
  id: string;
  issueKey: string;
  title: string;
  issueType: string;
  status: string;
}

export interface ReleaseDto {
  id: string;
  projectId: string;
  projectKey: string;
  version: string;
  name?: string;
  description?: string;
  releaseDate?: string;
  status: 'PLANNED' | 'RELEASED';
  issueCount: number;
  doneCount: number;
  issues: ReleaseIssueRef[];
}

export const releaseService = {
  list: (projectId: string) => apiFetch<ReleaseDto[]>(`/api/v1/projects/${projectId}/releases`, { method: 'GET' }),
  create: (projectId: string, r: { version: string; name?: string; description?: string; releaseDate?: string }) =>
    apiFetch<ReleaseDto>(`/api/v1/projects/${projectId}/releases`, { method: 'POST', body: JSON.stringify(r) }),
  addIssues: (id: string, issueIds: string[]) =>
    apiFetch<ReleaseDto>(`/api/v1/releases/${id}/issues`, { method: 'POST', body: JSON.stringify(issueIds) }),
  removeIssue: (id: string, issueId: string) =>
    apiFetch<ReleaseDto>(`/api/v1/releases/${id}/issues/${issueId}`, { method: 'DELETE' }),
  publish: (id: string) => apiFetch<ReleaseDto>(`/api/v1/releases/${id}/publish`, { method: 'POST' }),
  remove: (id: string) => apiFetch<void>(`/api/v1/releases/${id}`, { method: 'DELETE' }),
  notes: (id: string) => apiFetch<string>(`/api/v1/releases/${id}/notes`, { method: 'GET' }),
};
