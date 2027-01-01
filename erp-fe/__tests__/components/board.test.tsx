import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, within } from '@testing-library/react';
import { I18nProvider } from '@/lib/i18n';
import { KanbanColumn } from '@/features/board/kanban-column';
import { MentionInput } from '@/features/board/mention-input';
import { issueTypeBadge, priorityBadge, statusColumnTitle } from '@/features/board/issue-badges';
import type { KanbanIssue } from '@/features/board/types';

const issue = (o: Partial<KanbanIssue>): KanbanIssue => ({
  id: 'i1', key: 'ERP-1', title: 'Fix login', type: 'BUG', priority: 'HIGH', status: 'TODO', points: 3,
  assignee: { name: 'Nguyen Van A', avatar: '' }, ...o,
});
const wrap = (ui: React.ReactElement) => render(<I18nProvider>{ui}</I18nProvider>);

describe('KanbanColumn', () => {
  const setup = (issues: KanbanIssue[], status: KanbanIssue['status'] = 'TODO', extra = {}) => {
    const props = { onMove: vi.fn(), onOpen: vi.fn(), onDragChange: vi.fn(), draggedIssueId: null, ...extra };
    wrap(<KanbanColumn status={status} dotColor="bg-red-500" issues={issues} {...props} />);
    return props;
  };

  it('shows only issues of its status with a count', () => {
    setup([issue({}), issue({ id: 'i2', key: 'ERP-2', status: 'DONE' }), issue({ id: 'i3', key: 'ERP-3' })]);
    expect(screen.getAllByTestId('kanban-card')).toHaveLength(2);
    expect(screen.queryByText('ERP-2')).toBeNull();
    expect(within(screen.getByTestId('kanban-column-TODO')).getByText('2')).toBeInTheDocument();
  });

  it('shows count/limit and marks exceeded columns', () => {
    setup([issue({}), issue({ id: 'i2', key: 'ERP-2' }), issue({ id: 'i3', key: 'ERP-3' })], 'TODO', { wipLimit: 2 });
    const badge = screen.getByTestId('kanban-count-TODO');
    expect(badge).toHaveTextContent('3/2');
    expect(badge).toHaveAttribute('data-wip', 'over');
  });

  it('counts the whole board against the limit, not just the filtered cards', () => {
    setup([issue({})], 'TODO', { wipLimit: 2, totalCount: 2 });
    const badge = screen.getByTestId('kanban-count-TODO');
    expect(badge).toHaveTextContent('2/2');
    expect(badge).toHaveAttribute('data-wip', 'full');
  });

  it('renders the empty placeholder', () => {
    setup([], 'DONE');
    expect(screen.queryByTestId('kanban-card')).toBeNull();
  });

  it('opens a card on click and moves via the arrow button without opening', () => {
    const p = setup([issue({})]);
    fireEvent.click(screen.getByText('Fix login'));
    expect(p.onOpen).toHaveBeenCalledWith('i1');
    fireEvent.click(screen.getByRole('button'));
    expect(p.onMove).toHaveBeenCalledWith('i1', 'IN_PROGRESS');
    expect(p.onOpen).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['TODO', ['IN_PROGRESS']],
    ['IN_PROGRESS', ['IN_REVIEW']],
    ['IN_REVIEW', ['TODO', 'DONE']],
    ['DONE', ['IN_PROGRESS']],
  ] as const)('%s offers the right next statuses', (status, next) => {
    const p = setup([issue({ status })], status);
    const buttons = screen.getAllByRole('button');
    expect(buttons).toHaveLength(next.length);
    buttons.forEach((b) => fireEvent.click(b));
    expect(p.onMove.mock.calls.map((c) => c[1])).toEqual(next);
  });

  it('supports drag start/end and drop of a card id', () => {
    const p = setup([issue({})]);
    const data: Record<string, string> = {};
    const dataTransfer = { setData: (k: string, v: string) => { data[k] = v; }, getData: (k: string) => data[k] ?? '' };
    fireEvent.dragStart(screen.getByTestId('kanban-card'), { dataTransfer });
    expect(p.onDragChange).toHaveBeenCalledWith('i1');
    fireEvent.dragEnd(screen.getByTestId('kanban-card'));
    expect(p.onDragChange).toHaveBeenLastCalledWith(null);
    const col = screen.getByTestId('kanban-column-TODO');
    fireEvent.dragEnter(col);
    expect(col.className).toContain('border-dashed');
    fireEvent.drop(col, { dataTransfer });
    expect(p.onMove).toHaveBeenCalledWith('i1', 'TODO');
    expect(col.className).not.toContain('border-dashed');
  });

  it('ignores drops without an id', () => {
    const p = setup([]);
    fireEvent.drop(screen.getByTestId('kanban-column-TODO'), { dataTransfer: { getData: () => '' } });
    expect(p.onMove).not.toHaveBeenCalled();
  });

  it('dims the dragged card', () => {
    setup([issue({})], 'TODO', { draggedIssueId: 'i1' });
    expect(screen.getByTestId('kanban-card').className).toContain('opacity-40');
  });
});

describe('issue badges', () => {
  it('renders a badge per type, a label per priority and a title per status', () => {
    for (const t of ['EPIC', 'STORY', 'TASK', 'BUG'] as const) {
      const { unmount } = render(<>{issueTypeBadge(t)}</>);
      expect(screen.getByText(t)).toBeInTheDocument();
      unmount();
    }
    for (const p of ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'] as const) {
      const { container, unmount } = render(<>{priorityBadge(p)}</>);
      expect(container.textContent?.trim().length).toBeGreaterThan(0);
      unmount();
    }
    const titles = (['TODO', 'IN_PROGRESS', 'IN_REVIEW', 'DONE'] as const).map(statusColumnTitle);
    expect(new Set(titles).size).toBe(4);
  });
});

describe('MentionInput', () => {
  const candidates = [
    { userId: '1', fullName: 'Alice Smith', email: 'alice@x.io' },
    { userId: '2', fullName: 'Bob Jones', email: 'bob@x.io' },
  ];

  function Harness({ onChange }: { onChange?: (v: string) => void }) {
    const [v, setV] = React.useState('');
    return <I18nProvider><MentionInput value={v} onChange={(x) => { setV(x); onChange?.(x); }} candidates={candidates} placeholder="msg" /></I18nProvider>;
  }
  const type = (input: HTMLElement, value: string) => {
    (input as HTMLInputElement).setSelectionRange?.(value.length, value.length);
    fireEvent.change(input, { target: { value, selectionStart: value.length } });
  };

  it('shows suggestions after @ and filters by query', () => {
    render(<Harness />);
    const input = screen.getByPlaceholderText('msg');
    type(input, 'hi @');
    expect(screen.getAllByRole('option')).toHaveLength(2);
    type(input, 'hi @bo');
    expect(screen.getAllByRole('option')).toHaveLength(1);
    expect(screen.getByText('@bob')).toBeInTheDocument();
    type(input, 'hello');
    expect(screen.queryByRole('listbox')).toBeNull();
  });

  it('inserts the handle on click and on Enter, navigates with arrows', () => {
    const onChange = vi.fn();
    render(<Harness onChange={onChange} />);
    const input = screen.getByPlaceholderText('msg');
    type(input, '@');
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    expect(screen.getAllByRole('option')[1]).toHaveAttribute('aria-selected', 'true');
    fireEvent.keyDown(input, { key: 'ArrowUp' });
    fireEvent.keyDown(input, { key: 'ArrowUp' });
    expect(screen.getAllByRole('option')[1]).toHaveAttribute('aria-selected', 'true');
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(onChange).toHaveBeenLastCalledWith(expect.stringContaining('@bob'));
    type(input, '@al');
    fireEvent.mouseDown(screen.getByText('Alice Smith'));
    expect(onChange).toHaveBeenLastCalledWith(expect.stringContaining('@alice'));
  });

  it('Escape dismisses until the next edit; keys are ignored when closed', () => {
    render(<Harness />);
    const input = screen.getByPlaceholderText('msg');
    fireEvent.keyDown(input, { key: 'Enter' });
    type(input, '@');
    fireEvent.keyDown(input, { key: 'Escape' });
    expect(screen.queryByRole('listbox')).toBeNull();
    type(input, '@a');
    expect(screen.getByRole('listbox')).toBeInTheDocument();
  });
});

describe('WipLimitsDialog', () => {
  it('is read-only for members and saves limits for editors', async () => {
    const { WipLimitsDialog } = await import('@/features/board/wip-limits-dialog');
    const { QueryClient, QueryClientProvider } = await import('@tanstack/react-query');
    const { projectService } = await import('@/services/project');
    const spy = vi.spyOn(projectService, 'updateWipLimits').mockResolvedValue({ limits: [], canEdit: true });
    const qc = new QueryClient();
    const view = (canEdit: boolean) => (
      <QueryClientProvider client={qc}>
        <I18nProvider>
          <WipLimitsDialog open onOpenChange={() => {}} projectId="p1" data={{ canEdit, limits: [{ status: 'IN_PROGRESS', limit: 4 }] }} />
        </I18nProvider>
      </QueryClientProvider>
    );
    const { unmount } = render(view(false));
    expect(screen.getByLabelText(statusColumnTitle('IN_PROGRESS'))).toBeDisabled();
    expect(screen.queryByRole('button', { name: 'Lưu' })).toBeNull();
    unmount();

    render(view(true));
    const input = screen.getByLabelText(statusColumnTitle('IN_PROGRESS')) as HTMLInputElement;
    expect(input.value).toBe('4');
    fireEvent.change(screen.getByLabelText(statusColumnTitle('TODO')), { target: { value: '7' } });
    fireEvent.change(input, { target: { value: '' } });
    fireEvent.click(screen.getByRole('button', { name: 'Lưu' }));
    await vi.waitFor(() => expect(spy).toHaveBeenCalled());
    expect(spy).toHaveBeenCalledWith('p1', [
      { status: 'TODO', limit: 7 },
      { status: 'IN_PROGRESS', limit: null },
      { status: 'IN_REVIEW', limit: null },
      { status: 'DONE', limit: null },
    ]);
  });
});
