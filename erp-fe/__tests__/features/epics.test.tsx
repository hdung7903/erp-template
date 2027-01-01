import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';

vi.mock('next/link', () => ({ default: ({ href, children, ...r }: { href: string; children: React.ReactNode }) => <a href={href} {...r}>{children}</a> }));

import { I18nProvider } from '@/lib/i18n';
import { EpicChip } from '@/features/epics/epic-chip';
import { EpicPanel } from '@/features/epics/epic-panel';
import { EpicProgressBar } from '@/features/epics/epic-progress-bar';
import { NO_EPIC, contrastText, filterByEpic, issueProgress, percent, pointsProgress, safeColour } from '@/features/epics/epic-utils';
import type { EpicDto } from '@/services/epic';

const epic = (over: Partial<EpicDto> = {}): EpicDto => ({
  id: 'e1', projectId: 'p1', projectKey: 'HDW', epicKey: 'HDW-E1', name: 'Payments', colour: '#2563EB', status: 'OPEN',
  issueCount: 4, doneIssueCount: 1, storyPoints: 13, doneStoryPoints: 5, ...over,
});

describe('epic utils', () => {
  it('computes bounded percentages', () => {
    expect(percent(1, 4)).toBe(25);
    expect(percent(0, 0)).toBe(0);
    expect(percent(9, 4)).toBe(100);
    expect(issueProgress(epic())).toBe(25);
    expect(pointsProgress(epic())).toBe(38);
  });

  it('accepts only #RRGGBB colours', () => {
    expect(safeColour('#abcdef')).toBe('#abcdef');
    expect(safeColour('red; background:url(x)')).toBe('#7C3AED');
    expect(safeColour(undefined)).toBe('#7C3AED');
  });

  it('picks readable text colour', () => {
    expect(contrastText('#FFFFFF')).toBe('#18181B');
    expect(contrastText('#000000')).toBe('#FFFFFF');
  });

  it('filters issues by epic, no epic, or nothing', () => {
    const issues = [{ id: 1, epicId: 'e1' }, { id: 2, epicId: 'e2' }, { id: 3 }, { id: 4, epicId: null }];
    expect(filterByEpic(issues, null)).toHaveLength(4);
    expect(filterByEpic(issues, 'e1').map((i) => i.id)).toEqual([1]);
    expect(filterByEpic(issues, NO_EPIC).map((i) => i.id)).toEqual([3, 4]);
  });
});

describe('epic components', () => {
  it('chip renders the epic name with its colour and nothing without an epic', () => {
    const { container, rerender } = render(<EpicChip epicKey="HDW-E1" epicName="Payments" epicColour="#2563EB" />);
    const chip = screen.getByTestId('epic-chip');
    expect(chip.textContent).toBe('Payments');
    expect(chip.style.backgroundColor).toBe('rgb(37, 99, 235)');
    rerender(<EpicChip epicKey={undefined} />);
    expect(container.firstChild).toBeNull();
  });

  it('progress bar exposes its value to assistive tech', () => {
    render(<EpicProgressBar done={1} total={4} colour="#2563EB" label="Epic progress" />);
    expect(screen.getByRole('progressbar', { name: 'Epic progress' }).getAttribute('aria-valuenow')).toBe('25');
  });

  it('panel lists epics, toggles filter and hides when empty', () => {
    const onFilter = vi.fn();
    const { rerender, container } = render(
      <I18nProvider><EpicPanel projectKey="HDW" epics={[epic()]} filter={null} onFilter={onFilter} /></I18nProvider>,
    );
    expect(screen.getByText('Payments')).toBeTruthy();
    fireEvent.click(screen.getByText('Payments'));
    expect(onFilter).toHaveBeenLastCalledWith('e1');
    rerender(<I18nProvider><EpicPanel projectKey="HDW" epics={[epic()]} filter="e1" onFilter={onFilter} /></I18nProvider>);
    fireEvent.click(screen.getByText('Payments'));
    expect(onFilter).toHaveBeenLastCalledWith(null);
    expect(screen.getByRole('progressbar').getAttribute('aria-valuenow')).toBe('25');
    rerender(<I18nProvider><EpicPanel projectKey="HDW" epics={[]} filter={null} onFilter={onFilter} /></I18nProvider>);
    expect(container.querySelector('[data-testid="epic-panel"]')).toBeNull();
  });
});
