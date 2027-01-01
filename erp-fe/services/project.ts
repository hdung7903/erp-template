'use client';

import { apiFetch } from '@/lib/api-client';
import type { Require, Schemas } from '@/types/api';

export interface PageResponse<T> {
  content: T[];
  totalPages: number;
  totalElements: number;
  size: number;
  number: number;
}

export type ProjectRole = 'PRODUCT_OWNER' | 'SCRUM_MASTER' | 'DEVELOPER' | 'QA' | 'DESIGNER' | 'BA';

export type ProjectMemberDto = Omit<
  Require<Schemas['ProjectMemberDto'], 'id' | 'userId' | 'fullName' | 'email' | 'role'>,
  'role'
> & { role: ProjectRole };

export type ProjectDto = Omit<
  Require<Schemas['ProjectDto'], 'id' | 'name' | 'projectKey' | 'startDate' | 'createdAt' | 'methodology' | 'status' | 'memberCount'>,
  'status' | 'methodology' | 'members'
> & {
  status: 'PLANNING' | 'ACTIVE' | 'ON_HOLD' | 'COMPLETED';
  methodology: 'SCRUM' | 'KANBAN';
  members?: ProjectMemberDto[];
};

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

export type SprintDto = Omit<
  Require<Schemas['SprintDto'], 'id' | 'projectId' | 'name' | 'status' | 'totalIssues' | 'totalPoints' | 'completedPoints'>,
  'status'
> & { status: 'PLANNING' | 'ACTIVE' | 'COMPLETED' };

export type BurndownPoint = Omit<Require<Schemas['Point'], 'date' | 'label' | 'ideal'>, 'actual'> & { actual: number | null };

export type BurndownResponse = Omit<Require<Schemas['BurndownResponse'], 'sprintName' | 'totalPoints'>, 'points'> & {
  points: BurndownPoint[];
};

export interface VelocityPointDto {
  sprintName: string;
  committedPoints: number;
  completedPoints: number;
}

export interface UpdateProjectRequest {
  name?: string;
  description?: string;
  startDate?: string;
  endDate?: string;
  status?: 'PLANNING' | 'ACTIVE' | 'ON_HOLD' | 'COMPLETED' | 'CANCELLED';
}

export type BoardStatus = 'TODO' | 'IN_PROGRESS' | 'IN_REVIEW' | 'DONE';
export interface WipLimit {
  status: BoardStatus;
  /** null clears the limit */
  limit: number | null;
}
export interface BoardWipLimits {
  limits: WipLimit[];
  canEdit: boolean;
}

export interface CreateSprintRequest {
  name: string;
  goal?: string;
  startDate?: string; // yyyy-MM-dd
  endDate?: string;   // yyyy-MM-dd
  capacityPoints?: number;
}

/** PATCH /sprints/{id}: full replacement of the editable fields (omitted/null clears optional ones). */
export interface UpdateSprintRequest {
  name: string;
  goal?: string | null;
  startDate?: string | null; // yyyy-MM-dd
  endDate?: string | null;   // yyyy-MM-dd
  capacityPoints?: number | null;
}

export type SprintReportItem = Require<Schemas['SprintReportItem'], 'issueId' | 'issueKey' | 'title' | 'status' | 'storyPoints'>;

export type SprintReportDto = Omit<
  Require<
    Schemas['SprintReportDto'],
    | 'sprintId' | 'sprintName' | 'status'
    | 'committedPoints' | 'committedIssues' | 'addedPoints' | 'addedIssues' | 'removedPoints' | 'removedIssues'
    | 'completedPoints' | 'completedIssues' | 'incompletePoints' | 'incompleteIssues'
    | 'committed' | 'added' | 'removed' | 'completed' | 'incomplete'
  >,
  'committed' | 'added' | 'removed' | 'completed' | 'incomplete'
> & {
  committed: SprintReportItem[];
  added: SprintReportItem[];
  removed: SprintReportItem[];
  completed: SprintReportItem[];
  incomplete: SprintReportItem[];
};

export const projectService = {
  getProjects: (page: number = 0, size: number = 10) => {
    return apiFetch<PageResponse<ProjectDto>>('/api/v1/projects', {
      method: 'GET',
      params: { page, size },
    });
  },

  createProject: (request: CreateProjectRequest) => {
    return apiFetch<ProjectDto>('/api/v1/projects', {
      method: 'POST',
      body: JSON.stringify(request),
    });
  },

  getProjectDetail: (id: string) => {
    return apiFetch<ProjectDto>(`/api/v1/projects/${id}`, {
      method: 'GET',
    });
  },

  getProjectDetailByKey: (key: string) => {
    return apiFetch<ProjectDto>(`/api/v1/projects/key/${key}`, {
      method: 'GET',
    });
  },

  getSprints: (projectId: string) => {
    return apiFetch<SprintDto[]>(`/api/v1/projects/${projectId}/sprints`, {
      method: 'GET',
    });
  },

  getBurndown: (sprintId: string) => {
    return apiFetch<BurndownResponse>(`/api/v1/sprints/${sprintId}/reports/burndown`, {
      method: 'GET',
    });
  },

  updateProject: (id: string, request: UpdateProjectRequest) => {
    return apiFetch<ProjectDto>(`/api/v1/projects/${id}`, {
      method: 'PUT',
      body: JSON.stringify(request),
    });
  },

  getAssignableUsers: () =>
    apiFetch<ProjectMemberDto[]>('/api/v1/projects/assignable-users', { method: 'GET' }),

  addMember: (projectId: string, userId: string, role: ProjectRole) => {
    return apiFetch<ProjectDto>(`/api/v1/projects/${projectId}/members`, {
      method: 'POST',
      body: JSON.stringify({ userId, role }),
    });
  },

  removeMember: (projectId: string, userId: string) => {
    return apiFetch<ProjectDto>(`/api/v1/projects/${projectId}/members/${userId}`, {
      method: 'DELETE',
    });
  },

  createSprint: (projectId: string, request: CreateSprintRequest) => {
    return apiFetch<SprintDto>(`/api/v1/projects/${projectId}/sprints`, {
      method: 'POST',
      body: JSON.stringify(request),
    });
  },

  updateSprint: (sprintId: string, request: UpdateSprintRequest) => {
    return apiFetch<SprintDto>(`/api/v1/sprints/${sprintId}`, {
      method: 'PATCH',
      body: JSON.stringify(request),
    });
  },

  /** Only PLANNING sprints; their issues return to the backlog. */
  deleteSprint: (sprintId: string) => {
    return apiFetch<void>(`/api/v1/sprints/${sprintId}`, { method: 'DELETE' });
  },

  getSprintReport: (sprintId: string) => {
    return apiFetch<SprintReportDto>(`/api/v1/sprints/${sprintId}/report`, { method: 'GET' });
  },

  startSprint: (sprintId: string) => {
    return apiFetch<SprintDto>(`/api/v1/sprints/${sprintId}/start`, { method: 'POST' });
  },

  /** Closes the sprint; unfinished issues go to `moveUnfinishedToSprintId` or the backlog. */
  completeSprint: (sprintId: string, moveUnfinishedToSprintId?: string) => {
    return apiFetch<SprintDto>(`/api/v1/sprints/${sprintId}/complete`, {
      method: 'POST',
      body: JSON.stringify({ moveUnfinishedToSprintId: moveUnfinishedToSprintId ?? null }),
    });
  },

  getWipLimits: (projectId: string) =>
    apiFetch<Schemas['BoardWipLimitsDto']>(`/api/v1/projects/${projectId}/board/wip-limits`, { method: 'GET' }).then(
      (r): BoardWipLimits => ({
        canEdit: !!r.canEdit,
        limits: (r.limits ?? []).map((l) => ({ status: l.status as BoardStatus, limit: l.limit ?? null })),
      }),
    ),

  updateWipLimits: (projectId: string, limits: WipLimit[]) =>
    apiFetch<Schemas['BoardWipLimitsDto']>(`/api/v1/projects/${projectId}/board/wip-limits`, {
      method: 'PUT',
      body: JSON.stringify({ limits }),
    }),

  getVelocity: (projectId: string) => {
    return apiFetch<VelocityPointDto[]>(`/api/v1/projects/${projectId}/reports/velocity`, {
      method: 'GET',
    });
  },
};
