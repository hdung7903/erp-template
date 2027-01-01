import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

const apiFetch = vi.hoisted(() => vi.fn());
vi.mock('@/lib/api-client', () => ({ apiFetch, ApiError: class extends Error {} }));
const toast = vi.hoisted(() => ({ error: vi.fn(), success: vi.fn() }));
vi.mock('sonner', () => ({ toast }));

import { I18nProvider } from '@/lib/i18n';
import { SprintReportDialog } from '@/features/projects/sprint-report-dialog';
import { DeleteSprintDialog, EditSprintDialog } from '@/features/projects/sprint-manage-dialogs';
import { projectService, type SprintDto } from '@/services/project';

const wrap = (ui: React.ReactElement) => {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <I18nProvider>{ui}</I18nProvider>
    </QueryClientProvider>,
  );
};

const item = (key: string, points: number, status = 'TODO') => ({
  issueId: `id-${key}`, issueKey: key, title: `Title ${key}`, status, storyPoints: points,
});

const sprint = {
  id: 's1', projectId: 'p1', name: 'Sprint 1', status: 'PLANNING', totalIssues: 3, totalPoints: 8, completedPoints: 0,
  capacityPoints: 10, goal: 'Ship it', startDate: '2027-02-01T00:00:00', endDate: '2027-02-14T23:59:00',
} as SprintDto;

beforeEach(() => {
  apiFetch.mockReset();
  toast.success.mockReset();
});

describe('sprint service requests', () => {
  it('PATCH / DELETE / report hit the sprint endpoints', async () => {
    apiFetch.mockResolvedValue(undefined);
    await projectService.updateSprint('s1', { name: 'n', capacityPoints: 5 });
    expect(apiFetch).toHaveBeenCalledWith('/api/v1/sprints/s1', { method: 'PATCH', body: JSON.stringify({ name: 'n', capacityPoints: 5 }) });
    await projectService.deleteSprint('s1');
    expect(apiFetch).toHaveBeenCalledWith('/api/v1/sprints/s1', { method: 'DELETE' });
    await projectService.getSprintReport('s1');
    expect(apiFetch).toHaveBeenCalledWith('/api/v1/sprints/s1/report', { method: 'GET' });
  });
});

describe('SprintReportDialog', () => {
  it('renders committed/added/removed/completed/incomplete totals and issue lists', async () => {
    apiFetch.mockResolvedValue({
      sprintId: 's1', sprintName: 'Sprint 1', status: 'COMPLETED', goal: 'Ship it',
      committedPoints: 8, committedIssues: 2, addedPoints: 3, addedIssues: 1, removedPoints: 5, removedIssues: 1,
      completedPoints: 6, completedIssues: 2, incompletePoints: 5, incompleteIssues: 1,
      committed: [item('A-1', 3)], added: [item('A-3', 3)], removed: [item('A-2', 5)],
      completed: [item('A-1', 3, 'DONE'), item('A-3', 3, 'DONE')], incomplete: [item('A-4', 5)],
    });
    wrap(<SprintReportDialog sprintId="s1" onClose={() => undefined} />);
    expect(await screen.findByText('Title A-4')).toBeTruthy();
    expect(screen.getByText('Title A-2')).toBeTruthy();
    expect(apiFetch).toHaveBeenCalledWith('/api/v1/sprints/s1/report', { method: 'GET' });
    expect(screen.queryByTestId('sprint-report-legacy')).toBeNull();
  });

  it('warns when the sprint predates scope snapshots (legacyData)', async () => {
    apiFetch.mockResolvedValue({
      sprintId: 's0', sprintName: 'Old sprint', status: 'COMPLETED', legacyData: true,
      committedPoints: 3, committedIssues: 1, addedPoints: 0, addedIssues: 0, removedPoints: 0, removedIssues: 0,
      completedPoints: 3, completedIssues: 1, incompletePoints: 0, incompleteIssues: 0,
      committed: [item('A-1', 3, 'DONE')], added: [], removed: [], completed: [item('A-1', 3, 'DONE')], incomplete: [],
    });
    wrap(<SprintReportDialog sprintId="s0" onClose={() => undefined} />);
    expect(await screen.findByTestId('sprint-report-legacy')).toBeTruthy();
  });

  it('does not fetch while closed', () => {
    wrap(<SprintReportDialog sprintId={null} onClose={() => undefined} />);
    expect(apiFetch).not.toHaveBeenCalled();
  });
});

describe('EditSprintDialog', () => {
  it('prefills and submits the edited fields via PATCH', async () => {
    apiFetch.mockResolvedValue(sprint);
    const onClose = vi.fn();
    wrap(<EditSprintDialog sprint={sprint} onClose={onClose} />);
    const name = (await screen.findByLabelText(/Tên Sprint|Sprint name/)) as HTMLInputElement;
    expect(name.value).toBe('Sprint 1');
    fireEvent.change(name, { target: { value: 'Renamed' } });
    fireEvent.change(screen.getByLabelText(/Capacity/), { target: { value: '' } });
    fireEvent.submit(name.closest('form')!);
    await waitFor(() => expect(onClose).toHaveBeenCalled());
    const [url, opts] = apiFetch.mock.calls[0];
    expect(url).toBe('/api/v1/sprints/s1');
    expect(opts.method).toBe('PATCH');
    expect(JSON.parse(opts.body)).toMatchObject({ name: 'Renamed', goal: 'Ship it', startDate: '2027-02-01', endDate: '2027-02-14', capacityPoints: null });
  });
});

describe('DeleteSprintDialog', () => {
  it('calls DELETE on confirm', async () => {
    apiFetch.mockResolvedValue(undefined);
    const onClose = vi.fn();
    wrap(<DeleteSprintDialog sprint={sprint} onClose={onClose} />);
    fireEvent.click(await screen.findByRole('button', { name: /Xóa Sprint|Delete Sprint/ }));
    await waitFor(() => expect(onClose).toHaveBeenCalled());
    expect(apiFetch).toHaveBeenCalledWith('/api/v1/sprints/s1', { method: 'DELETE' });
  });
});
