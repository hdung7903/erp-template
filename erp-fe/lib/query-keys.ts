/**
 * TanStack Query keys, one namespace per domain so a mutation can invalidate a whole area:
 * `['projects', ...]`, `['issues', ...]`, `['tickets', ...]`. Other areas (HR, billing, settings)
 * keep their own namespaces; `['payroll', ...]` covers periods, payslips and settings.
 */
export const queryKeys = {
  projects: {
    all: ['projects'] as const,
    list: (page: number, size: number) => ['projects', 'list', page, size] as const,
    options: ['projects', 'options'] as const,
    byKey: (key: string) => ['projects', 'key', key] as const,
    board: (key: string) => ['projects', 'key', key, 'board'] as const,
    wipLimits: (id: string) => ['projects', 'id', id, 'wip-limits'] as const,
    backlog: (key: string) => ['projects', 'key', key, 'backlog'] as const,
    releases: (key: string) => ['projects', 'key', key, 'releases'] as const,
    epics: (key: string) => ['projects', 'key', key, 'epics'] as const,
    epicsById: (projectId: string) => ['projects', 'id', projectId, 'epics'] as const,
    assignableUsers: ['projects', 'assignable-users'] as const,
    members: (id: string) => ['projects', 'id', id, 'members'] as const,
    sprintReport: (sprintId: string) => ['projects', 'sprint-report', sprintId] as const,
    burndown: (sprintId: string) => ['projects', 'burndown', sprintId] as const,
  },
  issues: {
    all: ['issues'] as const,
    detail: (id: string) => ['issues', 'detail', id] as const,
    attachments: (id: string) => ['issues', 'detail', id, 'attachments'] as const,
    links: (id: string) => ['issues', 'detail', id, 'links'] as const,
    relations: (id: string) => ['issues', 'detail', id, 'relations'] as const,
    worklogs: (id: string) => ['issues', 'detail', id, 'worklogs'] as const,
  },
  tickets: {
    all: ['tickets'] as const,
    list: (category: string, page: number, size: number) => ['tickets', 'list', category, page, size] as const,
    detail: (id: string) => ['tickets', 'detail', id] as const,
    employeeOptions: ['tickets', 'employee-options'] as const,
  },
  payroll: {
    all: ['payroll'] as const,
    periods: ['payroll', 'periods'] as const,
    payslips: (periodId: string) => ['payroll', 'periods', periodId, 'payslips'] as const,
    adjustments: (periodId: string) => ['payroll', 'periods', periodId, 'adjustments'] as const,
    settings: ['payroll', 'settings'] as const,
    employees: ['payroll', 'employees'] as const,
    mine: ['payroll', 'me'] as const,
  },
};
