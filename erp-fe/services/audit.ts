'use client';

import { apiFetch } from '@/lib/api-client';
import type { PageResponse } from '@/services/hrm';

export interface AuditLogDto {
  id: string;
  userEmail?: string;
  action: 'CREATE' | 'UPDATE' | 'DELETE';
  entityName: string;
  entityId: string;
  details?: string;
  createdAt: string;
}

export interface AuditLogFilter {
  entity?: string;
  action?: string;
  user?: string;
  from?: string;
  to?: string;
  page?: number;
  size?: number;
}

export const auditService = {
  search: (filter: AuditLogFilter) =>
    apiFetch<PageResponse<AuditLogDto>>('/api/v1/audit-logs', { params: { ...filter } }),
  entities: () => apiFetch<string[]>('/api/v1/audit-logs/entities'),
};
