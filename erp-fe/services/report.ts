'use client';

import { apiFetch } from '@/lib/api-client';

export interface CumulativeFlowDto {
  statuses: string[];
  points: { date: string; counts: Record<string, number> }[];
}

export interface CycleStats {
  average?: number | null;
  median?: number | null;
  p85?: number | null;
}

export interface CycleTimeDto {
  days: number;
  completedCount: number;
  cycleTime: CycleStats;
  leadTime: CycleStats;
  throughput: { weekStart: string; completed: number }[];
  items: { issueKey: string; title: string; issueType: string; cycleDays?: number | null; leadDays: number; doneAt: string }[];
}

export interface MyWorkDto {
  hoursThisWeek: number;
  targetHours: number;
  overdueCount: number;
  openIssues: {
    id: string;
    issueKey: string;
    projectKey: string;
    title: string;
    status: string;
    priority: string;
    dueDate?: string;
    overdue: boolean;
  }[];
}

export interface ManagerInsightsDto {
  activeSprints: {
    projectKey: string;
    sprintName: string;
    totalPoints: number;
    donePoints: number;
    percentDone: number;
    daysLeft: number;
    atRisk: boolean;
  }[];
  overbookedPeople?: number | null;
  outstandingInvoices?: number | null;
}

export const reportService = {
  getCfd: (projectId: string, days = 30) =>
    apiFetch<CumulativeFlowDto>(`/api/v1/projects/${projectId}/reports/cfd`, { method: 'GET', params: { days } }),
  getCycleTime: (projectId: string, days = 90) =>
    apiFetch<CycleTimeDto>(`/api/v1/projects/${projectId}/reports/cycle-time`, { method: 'GET', params: { days } }),
  getMyWork: () => apiFetch<MyWorkDto>('/api/v1/dashboard/my-work', { method: 'GET', showErrorToast: false }),
  getManagerInsights: () =>
    apiFetch<ManagerInsightsDto>('/api/v1/dashboard/manager-insights', { method: 'GET', showErrorToast: false }),
};
