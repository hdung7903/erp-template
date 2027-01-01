import { describe, it, expect, vi, beforeEach } from 'vitest';

const apiFetch = vi.hoisted(() => vi.fn());
const apiDownload = vi.hoisted(() => vi.fn());
vi.mock('@/lib/api-client', () => ({ apiFetch, apiDownload, ApiError: class extends Error {} }));

import * as billing from '@/services/billing';
import * as calendar from '@/services/calendar';
import * as chat from '@/services/chat';
import * as epic from '@/services/epic';
import * as payroll from '@/services/payroll';
import * as hrm from '@/services/hrm';
import * as issue from '@/services/issue';
import * as notification from '@/services/notification';
import * as project from '@/services/project';
import * as release from '@/services/release';
import * as report from '@/services/report';
import * as resource from '@/services/resource';
import * as rolePermission from '@/services/role-permission';
import * as settings from '@/services/settings';
import * as ticket from '@/services/ticket';
import * as worklog from '@/services/worklog';

beforeEach(() => {
  apiFetch.mockReset();
  apiDownload.mockReset();
  apiFetch.mockResolvedValue({ content: [], totalElements: 0 });
});

/** Collects every exported *Service object (name ends with Service/Api) holding functions. */
function serviceObjects(mod: Record<string, unknown>) {
  return Object.entries(mod).filter(
    ([, v]) => v && typeof v === 'object' && Object.values(v as object).some((f) => typeof f === 'function'),
  ) as [string, Record<string, (...a: unknown[]) => unknown>][];
}

const modules: Record<string, Record<string, unknown>> = {
  billing, calendar, chat, epic, hrm, payroll, issue, notification, project, release, report, resource,
  rolePermission, settings, ticket, worklog,
};

describe.each(Object.entries(modules))('services/%s', (_name, mod) => {
  const objs = serviceObjects(mod);
  it('exposes at least one service object', () => expect(objs.length).toBeGreaterThan(0));

  for (const [svcName, svc] of objs) {
    for (const [method, fn] of Object.entries(svc)) {
      if (typeof fn !== 'function') continue;
      it(`${svcName}.${method} issues an /api/ request via apiFetch`, async () => {
        const args = Array.from({ length: fn.length || 4 }, (_, i) => (i === 0 ? 'id-1' : 'v'));
        try {
          await fn(...args);
        } catch {
          // some helpers post-process the (empty) mock response; the request is what we assert
        }
        const call = apiFetch.mock.calls[0] ?? apiDownload.mock.calls[0];
        expect(call).toBeDefined();
        const [endpoint, opts] = call;
        expect(String(endpoint)).toMatch(/^\/api\/v1\//);
        if (opts?.method && opts.method !== 'GET') expect(['POST', 'PUT', 'PATCH', 'DELETE']).toContain(opts.method);
      });
    }
  }
});

describe('specific request shapes', () => {
  it('settings.updateConfigs POSTs JSON', async () => {
    apiFetch.mockResolvedValue(undefined);
    await settings.settingsService.updateConfigs({ a: 'b' });
    expect(apiFetch).toHaveBeenCalledWith('/api/v1/settings', { method: 'POST', body: JSON.stringify({ a: 'b' }) });
  });
  it('release.create targets the project and serialises the body', async () => {
    await release.releaseService.create('p1', { version: '1.0' });
    expect(apiFetch).toHaveBeenCalledWith('/api/v1/projects/p1/releases', { method: 'POST', body: JSON.stringify({ version: '1.0' }) });
  });
  it('epic service targets project and epic routes', async () => {
    await epic.epicService.create('p1', { name: 'Pay', colour: '#112233' });
    expect(apiFetch).toHaveBeenLastCalledWith('/api/v1/projects/p1/epics', { method: 'POST', body: JSON.stringify({ name: 'Pay', colour: '#112233' }) });
    await epic.epicService.assignIssues('e1', ['i1']);
    expect(apiFetch).toHaveBeenLastCalledWith('/api/v1/epics/e1/issues', { method: 'POST', body: JSON.stringify(['i1']) });
    await epic.epicService.unassignIssue('e1', 'i1');
    expect(apiFetch).toHaveBeenLastCalledWith('/api/v1/epics/e1/issues/i1', { method: 'DELETE' });
  });
  it('report.getCfd passes days param', async () => {
    await report.reportService.getCfd('p1', 7);
    expect(apiFetch).toHaveBeenCalledWith('/api/v1/projects/p1/reports/cfd', { method: 'GET', params: { days: 7 } });
  });
  it('dashboard reports do not toast on error', async () => {
    await report.reportService.getMyWork();
    expect(apiFetch.mock.calls[0][1].showErrorToast).toBe(false);
  });
});
