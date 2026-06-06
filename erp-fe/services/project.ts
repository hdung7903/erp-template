'use client';

import { apiFetch } from '@/lib/api-client';

export interface PageResponse<T> {
  content: T[];
  totalPages: number;
  totalElements: number;
  size: number;
  number: number;
}

export interface ProjectMemberDto {
  id: string;
  userId: string;
  fullName: string;
  email: string;
  role: 'SCRUM_MASTER' | 'PRODUCT_OWNER' | 'DEVELOPER' | 'QA';
}

export interface ProjectDto {
  id: string;
  name: string;
  projectKey: string;
  description?: string;
  startDate: string;
  endDate?: string;
  status: 'PLANNING' | 'ACTIVE' | 'ON_HOLD' | 'COMPLETED';
  createdAt: string;
  
  sprintCycle?: string;
  methodology: 'SCRUM' | 'KANBAN';
  scrumMaster?: string;
  productOwner?: string;
  memberCount: number;
  members?: ProjectMemberDto[];
}

export interface CreateProjectRequest {
  name: string;
  projectKey: string;
  description?: string;
  startDate?: string;
  endDate?: string;
  methodology: 'SCRUM' | 'KANBAN';
  scrumMasterId?: string;
  productOwnerId?: string;
  sprintCycle?: string;
}

export interface SprintDto {
  id: string;
  projectId: string;
  name: string;
  goal?: string;
  startDate?: string;
  endDate?: string;
  status: 'PLANNING' | 'ACTIVE' | 'COMPLETED';
  totalIssues: number;
  totalPoints: number;
  completedPoints: number;
}

export interface BurndownPoint {
  date: string;
  label: string;
  ideal: number;
  actual: number | null;
}

export interface BurndownResponse {
  sprintName: string;
  totalPoints: number;
  points: BurndownPoint[];
}

export interface VelocityPointDto {
  sprintName: string;
  committedPoints: number;
  completedPoints: number;
}

export const projectService = {
  getProjects: (page: number = 0, size: number = 10) => {
    return apiFetch<PageResponse<ProjectDto>>('/api/projects', {
      method: 'GET',
      params: { page, size },
    });
  },

  createProject: (request: CreateProjectRequest) => {
    return apiFetch<ProjectDto>('/api/projects', {
      method: 'POST',
      body: JSON.stringify(request),
    });
  },

  getProjectDetail: (id: string) => {
    return apiFetch<ProjectDto>(`/api/projects/${id}`, {
      method: 'GET',
    });
  },

  getProjectDetailByKey: (key: string) => {
    return apiFetch<ProjectDto>(`/api/projects/key/${key}`, {
      method: 'GET',
    });
  },

  getSprints: (projectId: string) => {
    return apiFetch<SprintDto[]>(`/api/projects/${projectId}/sprints`, {
      method: 'GET',
    });
  },

  getBurndown: (sprintId: string) => {
    return apiFetch<BurndownResponse>(`/api/sprints/${sprintId}/reports/burndown`, {
      method: 'GET',
    });
  },

  getVelocity: (projectId: string) => {
    return apiFetch<VelocityPointDto[]>(`/api/projects/${projectId}/reports/velocity`, {
      method: 'GET',
    });
  },
};
