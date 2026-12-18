'use client';

import { apiFetch } from '@/lib/api-client';
import { Role, Permission } from '@/types/user';

// ====================================================
// REQUEST / RESPONSE TYPES
// ====================================================

export interface CreateRoleRequest {
  name: string;
  description?: string;
}

export interface CreatePermissionRequest {
  name: string;
  code: string;
  category?: string;
  description?: string;
}

// ====================================================
// API SERVICE — ROLES
// ====================================================

export const rolePermissionService = {
  // --- Roles ---
  getRoles: () => apiFetch<Role[]>('/api/v1/hrm/roles', { method: 'GET' }),

  createRole: (request: CreateRoleRequest) =>
    apiFetch<Role>('/api/v1/hrm/roles', {
      method: 'POST',
      body: JSON.stringify(request),
    }),

  updateRole: (id: string, request: CreateRoleRequest) =>
    apiFetch<Role>(`/api/v1/hrm/roles/${id}`, {
      method: 'PUT',
      body: JSON.stringify(request),
    }),

  deleteRole: (id: string) =>
    apiFetch<void>(`/api/v1/hrm/roles/${id}`, {
      method: 'DELETE',
      showErrorToast: false,
    }),

  // --- Permissions ---
  getPermissions: () => apiFetch<Permission[]>('/api/v1/hrm/permissions', { method: 'GET' }),

  createPermission: (request: CreatePermissionRequest) =>
    apiFetch<Permission>('/api/v1/hrm/permissions', {
      method: 'POST',
      body: JSON.stringify(request),
    }),

  updatePermission: (id: string, request: CreatePermissionRequest) =>
    apiFetch<Permission>(`/api/v1/hrm/permissions/${id}`, {
      method: 'PUT',
      body: JSON.stringify(request),
    }),

  deletePermission: (id: string) =>
    apiFetch<void>(`/api/v1/hrm/permissions/${id}`, {
      method: 'DELETE',
      showErrorToast: false,
    }),

  // --- Permission Matrix ---
  getMatrix: () =>
    apiFetch<Record<string, string[]>>('/api/v1/hrm/roles/matrix', { method: 'GET' }),

  updateMatrix: (matrix: Record<string, string[]>) =>
    apiFetch<void>('/api/v1/hrm/roles/matrix', {
      method: 'POST',
      body: JSON.stringify(matrix),
    }),
};
