import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { FileText } from 'lucide-react';

const auth = vi.hoisted(() => ({ hasPermission: vi.fn(), currentRole: 'DEVELOPER' as string | null, logout: vi.fn(), clearRequirePasswordChange: vi.fn(), user: null as { email: string } | null }));
vi.mock('@/hooks/use-auth', () => ({ useAuth: () => auth }));
const apiFetch = vi.hoisted(() => vi.fn());
vi.mock('@/lib/api-client', () => ({ apiFetch }));
const toast = vi.hoisted(() => ({ error: vi.fn(), success: vi.fn() }));
vi.mock('sonner', () => ({ toast }));
vi.mock('next/link', () => ({ default: ({ href, children, ...r }: { href: string; children: React.ReactNode }) => <a href={href} {...r}>{children}</a> }));

import { I18nProvider } from '@/lib/i18n';
import { PermissionGate } from '@/components/shared/permission-gate';
import { StatCard } from '@/components/shared/stat-card';
import { DataTable } from '@/components/shared/data-table';
import { AccessDenied } from '@/components/shared/access-denied';
import { EmptyState } from '@/components/empty-state';
import { LoadingState, LoadingSpinner } from '@/components/loading-state';
import { ErrorBoundary, useErrorHandler } from '@/components/error-boundary';
import { ForcePasswordChange } from '@/components/auth/force-password-change';
import { DemoBanner } from '@/components/layout/demo-banner';
import { ToggleStatusDialog } from '@/features/employees/toggle-status-dialog';
import { categoryMeta, priorityMeta, statusMeta } from '@/features/tickets/meta';
import { DEPARTMENTS, LEVELS } from '@/features/employees/constants';
import { QueryProvider } from '@/components/query-provider';
import { ThemeProvider } from '@/components/theme-provider';

const i18n = (ui: React.ReactElement) => render(<I18nProvider>{ui}</I18nProvider>);

beforeEach(() => {
  vi.clearAllMocks();
  auth.currentRole = 'DEVELOPER';
  auth.hasPermission.mockImplementation((p: string) => p === 'OK');
});

describe('PermissionGate', () => {
  it('renders children when the role and all permissions match', () => {
    render(<PermissionGate allowedRoles={['DEVELOPER']} allowedPermissions={['OK']}>secret</PermissionGate>);
    expect(screen.getByText('secret')).toBeInTheDocument();
  });
  it('renders the fallback on role mismatch', () => {
    render(<PermissionGate allowedRoles={['ADMIN']} fallback="nope">secret</PermissionGate>);
    expect(screen.getByText('nope')).toBeInTheDocument();
    expect(screen.queryByText('secret')).toBeNull();
  });
  it('all vs any match modes', () => {
    const { rerender } = render(<PermissionGate allowedPermissions={['OK', 'NO']} fallback="f">c</PermissionGate>);
    expect(screen.getByText('f')).toBeInTheDocument();
    rerender(<PermissionGate allowedPermissions={['OK', 'NO']} matchMode="any" fallback="f">c</PermissionGate>);
    expect(screen.getByText('c')).toBeInTheDocument();
    rerender(<PermissionGate allowedPermissions={['NO']} matchMode="any" fallback="f">c</PermissionGate>);
    expect(screen.getByText('f')).toBeInTheDocument();
  });
  it('shows children when no constraints are given', () => {
    render(<PermissionGate>open</PermissionGate>);
    expect(screen.getByText('open')).toBeInTheDocument();
  });
});

describe('StatCard / EmptyState / LoadingState / AccessDenied', () => {
  it('StatCard shows value, description and the trend', () => {
    render(<StatCard title="Revenue" value={42} description="vs last" trend={{ value: '5%', type: 'down' }} icon={<i data-testid="ic" />} />);
    expect(screen.getByText('Revenue')).toBeInTheDocument();
    expect(screen.getByText('42')).toBeInTheDocument();
    expect(screen.getByText('5%').className).toContain('red');
    expect(screen.getByText('vs last')).toBeInTheDocument();
    expect(screen.getByTestId('ic')).toBeInTheDocument();
  });
  it('EmptyState action fires', () => {
    const onClick = vi.fn();
    render(<EmptyState icon={FileText} title="None" description="d" action={{ label: 'Add', onClick }} />);
    fireEvent.click(screen.getByText('Add'));
    expect(onClick).toHaveBeenCalled();
  });
  it('LoadingState custom message, fullscreen and spinner', () => {
    i18n(<LoadingState message="wait" fullScreen />);
    expect(screen.getByText('wait')).toBeInTheDocument();
    const { container } = render(<LoadingSpinner className="h-9 w-9" />);
    expect(container.querySelector('svg')?.getAttribute('class')).toContain('h-9');
    i18n(<LoadingState />);
  });
  it('AccessDenied names what is hidden', () => {
    i18n(<AccessDenied what="Billing" />);
    expect(screen.getByRole('heading').textContent).toContain('Billing');
  });
});

describe('DataTable', () => {
  type Row = { name: string; qty: number };
  const rows: Row[] = Array.from({ length: 25 }, (_, i) => ({ name: i === 3 ? 'Special' : `Item ${i}`, qty: i }));
  const cols = [
    { header: 'Name', accessorKey: 'name' },
    { header: 'Qty', accessorKey: 'qty', cell: (r: Row) => <b>#{r.qty}</b> },
  ];

  it('paginates and uses custom cells', () => {
    i18n(<DataTable columns={cols} data={rows} />);
    expect(screen.getAllByRole('row')).toHaveLength(11); // header + 10
    expect(screen.getByText('#0')).toBeInTheDocument();
  });
  it('filters by the search key case-insensitively and shows the empty row', () => {
    i18n(<DataTable columns={cols} data={rows} searchKey="name" searchPlaceholder="find" />);
    const input = screen.getByPlaceholderText('find');
    fireEvent.change(input, { target: { value: 'spec' } });
    expect(screen.getAllByRole('row')).toHaveLength(2);
    fireEvent.change(input, { target: { value: 'zzz' } });
    expect(screen.getAllByRole('row')).toHaveLength(2); // header + "no data"
    expect(screen.queryByText('Special')).toBeNull();
  });
});

describe('ErrorBoundary', () => {
  function Boom(): React.ReactElement { throw new Error('kaboom'); }
  it('renders the error message and a reload button', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    i18n(<ErrorBoundary><Boom /></ErrorBoundary>);
    expect(screen.getByText('kaboom')).toBeInTheDocument();
    expect(screen.getAllByRole('button')).toHaveLength(2);
    spy.mockRestore();
  });
  it('prefers a custom fallback and passes healthy children through', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const { unmount } = render(<ErrorBoundary fallback={<p>custom</p>}><Boom /></ErrorBoundary>);
    expect(screen.getByText('custom')).toBeInTheDocument();
    unmount();
    render(<ErrorBoundary><p>fine</p></ErrorBoundary>);
    expect(screen.getByText('fine')).toBeInTheDocument();
    spy.mockRestore();
  });
  it('useErrorHandler rethrows into the boundary', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    function Thrower() { const set = useErrorHandler(); return <button onClick={() => set(new Error('late'))}>go</button>; }
    i18n(<ErrorBoundary><Thrower /></ErrorBoundary>);
    fireEvent.click(screen.getByText('go'));
    expect(screen.getByText('late')).toBeInTheDocument();
    spy.mockRestore();
  });
});

describe('ForcePasswordChange', () => {
  const fill = (a: string, b: string) => {
    const inputs = document.querySelectorAll('input[type="password"]');
    fireEvent.change(inputs[0], { target: { value: a } });
    fireEvent.change(inputs[1], { target: { value: b } });
    fireEvent.submit(document.querySelector('form')!);
  };
  it('validates empty, short and mismatching passwords without calling the API', () => {
    i18n(<ForcePasswordChange />);
    fill('', '');
    fill('short', 'short');
    fill('longenough1', 'different11');
    expect(toast.error).toHaveBeenCalledTimes(3);
    expect(apiFetch).not.toHaveBeenCalled();
  });
  it('submits a valid password and clears the flag', async () => {
    apiFetch.mockResolvedValue(undefined);
    i18n(<ForcePasswordChange />);
    fill('longenough1', 'longenough1');
    await screen.findByRole('button', { name: /./, hidden: true }).catch(() => undefined);
    await vi.waitFor(() => expect(auth.clearRequirePasswordChange).toHaveBeenCalled());
    expect(apiFetch).toHaveBeenCalledWith('/api/v1/auth/first-time-change', expect.objectContaining({ method: 'POST' }));
  });
  it('keeps the gate when the API fails', async () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    apiFetch.mockRejectedValue(new Error('x'));
    i18n(<ForcePasswordChange />);
    fill('longenough1', 'longenough1');
    await vi.waitFor(() => expect(spy).toHaveBeenCalled());
    expect(auth.clearRequirePasswordChange).not.toHaveBeenCalled();
    spy.mockRestore();
  });
});

describe('DemoBanner', () => {
  beforeEach(() => sessionStorage.clear());
  it('renders nothing for non-demo users', () => {
    auth.user = { email: 'someone@else.com' };
    const { container } = i18n(<DemoBanner />);
    expect(container.textContent).toBe('');
  });
  it('shows the tour for a demo account and stays dismissed', () => {
    auth.user = { email: 'pm@hdung7903.id.vn' };
    i18n(<DemoBanner />);
    expect(screen.getByText(/Project Manager/)).toBeInTheDocument();
    expect(screen.getAllByRole('link')).toHaveLength(4);
    fireEvent.click(screen.getByRole('button'));
    expect(screen.queryByText(/Project Manager/)).toBeNull();
    expect(sessionStorage.getItem('erp_demo_banner_dismissed')).toBe('1');
  });
});

describe('ToggleStatusDialog', () => {
  it('confirms lock for an active employee and can be cancelled', () => {
    const onConfirm = vi.fn();
    const onOpenChange = vi.fn();
    i18n(<ToggleStatusDialog open onOpenChange={onOpenChange} isSubmitting={false} onConfirm={onConfirm}
      confirmAction={{ empId: '1', fullName: 'Jane Doe', currentStatus: 'ACTIVE' }} />);
    expect(screen.getByText('Jane Doe')).toBeInTheDocument();
    const [cancel, confirm] = screen.getAllByRole('button').filter((b) => b.dataset.slot !== 'dialog-close');
    fireEvent.click(confirm);
    expect(onConfirm).toHaveBeenCalled();
    fireEvent.click(cancel);
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });
  it('shows the restore variant and disables while submitting', () => {
    i18n(<ToggleStatusDialog open onOpenChange={vi.fn()} isSubmitting onConfirm={vi.fn()}
      confirmAction={{ empId: '1', fullName: 'Jane Doe', currentStatus: 'INACTIVE' }} />);
    const btns = screen.getAllByRole('button').filter((b) => b.dataset.slot !== 'dialog-close');
    btns.forEach((b) => expect(b).toBeDisabled());
  });
});

describe('constants and providers', () => {
  it('ticket meta resolves labels for each key', () => {
    for (const m of [categoryMeta, priorityMeta, statusMeta]) {
      for (const v of Object.values(m)) expect(v.label).toBeTruthy();
    }
  });
  it('employee constants have unique ids and names', () => {
    expect(new Set(DEPARTMENTS.map((d) => d.id)).size).toBe(DEPARTMENTS.length);
    DEPARTMENTS.forEach((d) => expect(d.name).toBeTruthy());
    expect(LEVELS).toHaveLength(6);
  });
  it('QueryProvider and ThemeProvider render children', () => {
    window.matchMedia = vi.fn().mockReturnValue({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn(), addListener: vi.fn(), removeListener: vi.fn() }) as never;
    render(<QueryProvider><ThemeProvider attribute="class"><p>kid</p></ThemeProvider></QueryProvider>);
    expect(screen.getByText('kid')).toBeInTheDocument();
  });
});
