'use client';

import { apiFetch } from '@/lib/api-client';

export interface AllocationDto {
  id: string;
  userId: string;
  userName: string;
  projectId: string;
  projectKey: string;
  projectName: string;
  percent: number;
  startDate: string;
  endDate: string;
  role?: string;
}

export interface CreateAllocationRequest {
  userId: string;
  projectId: string;
  percent: number;
  startDate: string;
  endDate: string;
  role?: string;
}

export interface UtilizationCell {
  weekStart: string;
  allocatedPercent: number;
  capacityPercent: number;
  overbooked: boolean;
  projects: string[];
}

export interface UtilizationRow {
  userId: string;
  userName: string;
  department?: string;
  level?: string;
  cells: UtilizationCell[];
}

export interface UtilizationDto {
  weeks: string[];
  rows: UtilizationRow[];
}

export interface PersonDto {
  userId: string;
  userName: string;
  department?: string;
  level?: string;
  skills: { name: string; proficiency: string }[];
  avgFreePercent: number;
  overbooked: boolean;
}

export const resourceService = {
  findPeople: (skill: string, minLevel?: string, weeks = 4) =>
    apiFetch<PersonDto[]>('/api/v1/resources/people', { method: 'GET', params: { skill, minLevel, weeks } }),

  getUtilization: (from: string, weeks: number) =>
    apiFetch<UtilizationDto>('/api/v1/resources/utilization', { method: 'GET', params: { from, weeks } }),

  getAllocations: (projectId?: string) =>
    apiFetch<AllocationDto[]>('/api/v1/resources/allocations', {
      method: 'GET',
      params: projectId ? { projectId } : undefined,
    }),

  createAllocation: (request: CreateAllocationRequest) =>
    apiFetch<AllocationDto>('/api/v1/resources/allocations', { method: 'POST', body: JSON.stringify(request) }),

  deleteAllocation: (id: string) => apiFetch<void>(`/api/v1/resources/allocations/${id}`, { method: 'DELETE' }),
};
