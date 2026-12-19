'use client';

import { apiDownload, apiFetch } from '@/lib/api-client';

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

  exportMyTimesheet: (from: string, to: string) =>
    apiDownload(`/api/v1/timesheets/me/export.xlsx?from=${from}&to=${to}`, `timesheet-${from}_${to}.xlsx`),

  exportProjectTimesheet: (projectId: string, from: string, to: string) =>
    apiDownload(`/api/v1/projects/${projectId}/timesheet/export.xlsx?from=${from}&to=${to}`, `timesheet-project-${from}_${to}.xlsx`),

  getProjectTimesheet: (projectId: string, from: string, to: string) =>
    apiFetch<TimesheetDto>(`/api/v1/projects/${projectId}/timesheet`, {
      method: 'GET',
      params: { from, to },
    }),
};

export interface TimesheetSubmissionDto {
  id?: string;
  userId: string;
  userName: string;
  weekStart: string;
  status: 'NONE' | 'SUBMITTED' | 'APPROVED' | 'REJECTED';
  totalHours: number;
  submittedAt?: string;
  reviewComment?: string | null;
  reviewedByName?: string | null;
}

export const timesheetApprovalService = {
  getStatus: (week: string) =>
    apiFetch<TimesheetSubmissionDto>('/api/v1/timesheets/me/status', { method: 'GET', params: { week } }),
  submit: (week: string) =>
    apiFetch<TimesheetSubmissionDto>('/api/v1/timesheets/me/submit', { method: 'POST', params: { week } }),
  getPending: () => apiFetch<TimesheetSubmissionDto[]>('/api/v1/timesheets/approvals', { method: 'GET' }),
  approve: (id: string) =>
    apiFetch<TimesheetSubmissionDto>(`/api/v1/timesheets/approvals/${id}/approve`, { method: 'POST' }),
  reject: (id: string, comment: string) =>
    apiFetch<TimesheetSubmissionDto>(`/api/v1/timesheets/approvals/${id}/reject`, {
      method: 'POST',
      body: JSON.stringify({ comment }),
    }),
};
