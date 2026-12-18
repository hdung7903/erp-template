'use client';

import { apiFetch } from '@/lib/api-client';

export interface WorkLogDto {
  id: string;
  issueId: string;
  issueKey: string;
  issueTitle: string;
  projectId: string;
  projectKey: string;
  userId: string;
  userName: string;
  workDate: string; // yyyy-MM-dd
  hours: number;
  description?: string;
  createdAt: string;
}

export interface CreateWorkLogRequest {
  workDate: string; // yyyy-MM-dd
  hours: number;
  description?: string;
}

export interface TimesheetMemberSummary {
  userId: string;
  userName: string;
  levelName?: string;
  hours: number;
  hourlyRate?: number;
  cost?: number;
}

export interface TimesheetDto {
  from: string;
  to: string;
  totalHours: number;
  /** Only present on project timesheets (VND) */
  totalCost?: number;
  hoursByDate: Record<string, number>;
  members: TimesheetMemberSummary[];
  entries: WorkLogDto[];
}

export const worklogService = {
  getIssueWorkLogs: (issueId: string) =>
    apiFetch<WorkLogDto[]>(`/api/v1/issues/${issueId}/worklogs`, { method: 'GET' }),

  logWork: (issueId: string, request: CreateWorkLogRequest) =>
    apiFetch<WorkLogDto>(`/api/v1/issues/${issueId}/worklogs`, {
      method: 'POST',
      body: JSON.stringify(request),
    }),

  deleteWorkLog: (id: string) => apiFetch<void>(`/api/v1/worklogs/${id}`, { method: 'DELETE' }),

  getMyTimesheet: (from: string, to: string) =>
    apiFetch<TimesheetDto>('/api/v1/timesheets/me', { method: 'GET', params: { from, to } }),

  getProjectTimesheet: (projectId: string, from: string, to: string) =>
    apiFetch<TimesheetDto>(`/api/v1/projects/${projectId}/timesheet`, {
      method: 'GET',
      params: { from, to },
    }),
};
