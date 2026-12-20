'use client';

import { apiFetch } from '@/lib/api-client';
import type { Require, Schemas } from '@/types/api';

export type AllocationDto = Require<
  Schemas['AllocationDto'],
  'id' | 'userId' | 'userName' | 'projectId' | 'projectKey' | 'projectName' | 'percent' | 'startDate' | 'endDate'
>;

export type CreateAllocationRequest = Schemas['CreateAllocationRequest'];

export type UtilizationCell = Require<
  Schemas['Cell'],
  'weekStart' | 'allocatedPercent' | 'capacityPercent' | 'overbooked' | 'projects'
>;

export type UtilizationRow = Omit<Require<Schemas['Row'], 'userId' | 'userName' | 'cells'>, 'cells'> & {
  cells: UtilizationCell[];
};

export type UtilizationDto = { weeks: string[]; rows: UtilizationRow[] };

export type PersonDto = Omit<
  Require<Schemas['PersonDto'], 'userId' | 'userName' | 'skills' | 'avgFreePercent' | 'overbooked'>,
  'skills'
> & { skills: { name: string; proficiency: string }[] };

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
