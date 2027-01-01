import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

const apiFetch = vi.hoisted(() => vi.fn());
const apiDownload = vi.hoisted(() => vi.fn());
vi.mock('@/lib/api-client', () => ({ apiFetch, apiDownload, ApiError: class extends Error {} }));
const toast = vi.hoisted(() => ({ error: vi.fn(), success: vi.fn() }));
vi.mock('sonner', () => ({ toast }));

import { I18nProvider } from '@/lib/i18n';
import { AdjustmentsDialog } from '@/features/payroll/adjustments-dialog';
import { ConfirmAction } from '@/features/payroll/confirm-action';
import { MyPayslipList } from '@/features/payroll/my-payslips';
import { PayrollSummary } from '@/features/payroll/payroll-summary';
import { PayslipBreakdown } from '@/features/payroll/payslip-breakdown';
import { PayslipReviewTable } from '@/features/payroll/payslip-review-table';
import { PeriodList } from '@/features/payroll/period-list';
import { PeriodStatusBadge } from '@/features/payroll/period-status-badge';
import type { PayrollAdjustmentDto, PayrollPeriodDto, PayslipDto } from '@/services/payroll';

const wrap = (ui: React.ReactElement) => {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <I18nProvider>{ui}</I18nProvider>
    </QueryClientProvider>,
  );
};

const digits = (s: string | null) => (s ?? '').replace(/\D/g, '');

const totals = { employees: 2, grossIncome: 50_000_000, insurance: 5_250_000, personalIncomeTax: 1_234_000, bonuses: 0, deductions: 0, netPay: 43_516_000 };

const period = (over: Partial<PayrollPeriodDto> = {}): PayrollPeriodDto => ({
  id: 'per-1', year: 2026, month: 12, status: 'CALCULATED', createdAt: '2026-12-01T00:00:00Z', totals, ...over,
}) as PayrollPeriodDto;

const adj = (over: Partial<PayrollAdjustmentDto> = {}): PayrollAdjustmentDto => ({
  id: 'a1', periodId: 'per-1', userId: 'u1', employeeName: 'Trần Thị Linh', type: 'BONUS', amount: 2_000_000, reason: 'Thưởng dự án', ...over,
}) as PayrollAdjustmentDto;

const payslip = (over: Partial<PayslipDto> = {}): PayslipDto => ({
  id: 'ps-1', periodId: 'per-1', year: 2026, month: 12, periodStatus: 'PAID', userId: 'u1',
  employeeName: 'Trần Thị Linh', employeeEmail: 'linh@erp.local', contractCode: 'HD-001',
  baseSalary: 30_000_000, standardDays: 23, workedDays: 21, paidLeaveDays: 1, unpaidLeaveDays: 1, payableDays: 22,
  proratedSalary: 28_695_652, allowanceTotal: 1_000_000, bonusTotal: 2_000_000, deductionTotal: 500_000,
  grossIncome: 31_695_652, insuranceSalary: 30_000_000, socialInsurance: 2_400_000, healthInsurance: 450_000,
  unemploymentInsurance: 300_000, insuranceTotal: 3_150_000, dependents: 1, familyDeduction: 15_400_000,
  taxableIncome: 28_545_652, assessableIncome: 13_145_652, personalIncomeTax: 1_221_848, netPay: 26_823_804,
  allowances: [{ name: 'Ăn trưa', amount: 1_000_000 }],
  segments: [
    { from: '2026-12-01', to: '2026-12-15', basicSalary: 28_000_000, payableDays: 11, amount: 13_391_304 },
    { from: '2026-12-16', to: '2026-12-31', basicSalary: 30_000_000, payableDays: 11, amount: 15_304_348 },
  ],
  taxSlices: [
    { from: 0, to: 5_000_000, rate: 0.05, taxableAmount: 5_000_000, tax: 250_000 },
    { from: 5_000_000, to: 10_000_000, rate: 0.1, taxableAmount: 5_000_000, tax: 500_000 },
  ],
  adjustments: [adj(), adj({ id: 'a2', type: 'DEDUCTION', amount: 500_000, reason: 'Tạm ứng' })],
  warnings: ['NO_INSURANCE_UNPAID_DAYS', 'UNKNOWN_CODE'],
  ...over,
}) as PayslipDto;

beforeEach(() => {
  apiFetch.mockReset();
  apiDownload.mockReset();
  toast.success.mockReset();
});

describe('PeriodStatusBadge and PayrollSummary', () => {
  it('shows the translated status', () => {
    wrap(<PeriodStatusBadge status="APPROVED" />);
    expect(screen.getByTestId('period-status').textContent).toBe('Đã duyệt');
  });

  it('shows the server totals as five cards', () => {
    wrap(<PayrollSummary totals={totals} />);
    const summary = screen.getByTestId('payroll-summary');
    expect(summary.textContent).toContain('2');
    expect(digits(summary.textContent)).toContain('43516000');
  });
});

describe('PeriodList', () => {
  it('shows an empty state', () => {
    wrap(<PeriodList periods={[]} selectedId={null} onSelect={vi.fn()} />);
    expect(screen.getByText(/Chưa có kỳ lương/)).toBeTruthy();
  });

  it('marks the selected period and reports clicks', () => {
    const onSelect = vi.fn();
    wrap(<PeriodList periods={[period(), period({ id: 'per-2', month: 11, status: 'PAID' })]} selectedId="per-1" onSelect={onSelect} />);
    const buttons = screen.getAllByRole('button');
    expect(buttons[0].getAttribute('aria-current')).toBe('true');
    expect(buttons[1].getAttribute('aria-current')).toBeNull();
    expect(buttons[1].textContent).toContain('11/2026');
    fireEvent.click(buttons[1]);
    expect(onSelect).toHaveBeenCalledWith('per-2');
  });
});

describe('PayslipBreakdown', () => {
  it('renders income, deductions, segments, tax slices and known warnings', () => {
    const onDownload = vi.fn();
    wrap(<PayslipBreakdown payslip={payslip()} onDownload={onDownload} />);
    const root = screen.getByTestId('payslip-breakdown');
    expect(root.textContent).toContain('HD-001');
    expect(root.textContent).toContain('Ăn trưa');
    expect(root.textContent).toContain('Thưởng dự án');
    expect(root.textContent).toContain('Tạm ứng');
    expect(root.textContent).toContain('Mức lương trong kỳ');
    expect(root.textContent).toContain('16/12/2026');
    expect(digits(root.textContent)).toContain('26823804');
    expect(screen.getByRole('list', { name: /thuế/i }).children).toHaveLength(2);
    expect(screen.getByText(/Không đóng bảo hiểm/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Tải PDF/ }));
    expect(onDownload).toHaveBeenCalledOnce();
  });

  it('hides segments for one salary, tax slices when none, and the download without a handler', () => {
    wrap(<PayslipBreakdown payslip={payslip({ segments: [payslip().segments[0]], taxSlices: [], warnings: [], contractCode: undefined })} />);
    const root = screen.getByTestId('payslip-breakdown');
    expect(root.textContent).not.toContain('Mức lương trong kỳ');
    expect(screen.queryByRole('button')).toBeNull();
    expect(screen.queryByText(/Không đóng bảo hiểm/)).toBeNull();
  });
});

describe('PayslipReviewTable', () => {
  const rows = [
    payslip(),
    payslip({ id: 'ps-2', userId: 'u2', employeeName: 'Lê Văn Nam', employeeEmail: 'nam@erp.local', warnings: [], netPay: 10_000_000 }),
  ];

  it('filters by name without accents and shows an empty row', () => {
    wrap(<PayslipReviewTable payslips={rows} onDownload={vi.fn()} />);
    const search = screen.getByRole('searchbox');
    fireEvent.change(search, { target: { value: 'nam' } });
    expect(screen.queryByText('Trần Thị Linh')).toBeNull();
    expect(screen.getByText('Lê Văn Nam')).toBeTruthy();
    fireEvent.change(search, { target: { value: 'zzz' } });
    expect(screen.getByText('Không có phiếu lương nào.')).toBeTruthy();
  });

  it('expands one row to its breakdown and downloads by id', () => {
    const onDownload = vi.fn();
    wrap(<PayslipReviewTable payslips={rows} onDownload={onDownload} />);
    const toggle = screen.getByRole('button', { name: 'Xem chi tiết Lê Văn Nam' });
    fireEvent.click(toggle);
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    fireEvent.click(screen.getByRole('button', { name: /Tải PDF/ }));
    expect(onDownload).toHaveBeenCalledWith('ps-2');
    fireEvent.click(screen.getByText('Lê Văn Nam'));
    expect(screen.queryByTestId('payslip-breakdown')).toBeNull();
  });
});

describe('MyPayslipList', () => {
  it('shows an empty state', () => {
    wrap(<MyPayslipList payslips={[]} onDownload={vi.fn()} />);
    expect(screen.getByText('Bạn chưa có phiếu lương nào được duyệt.')).toBeTruthy();
  });

  it('opens the newest payslip first and toggles others', () => {
    const onDownload = vi.fn();
    const older = payslip({ id: 'ps-old', month: 11, periodStatus: 'PAID' });
    const newer = payslip({ id: 'ps-new', month: 12, periodStatus: 'APPROVED' });
    wrap(<MyPayslipList payslips={[older, newer]} onDownload={onDownload} />);
    const [first, second] = screen.getAllByRole('button', { expanded: undefined }).filter((b) => b.hasAttribute('aria-expanded'));
    expect(first.textContent).toContain('12/2026');
    expect(first.getAttribute('aria-expanded')).toBe('true');
    fireEvent.click(screen.getByRole('button', { name: /Tải PDF/ }));
    expect(onDownload).toHaveBeenCalledWith(newer);
    fireEvent.click(second);
    expect(second.getAttribute('aria-expanded')).toBe('true');
    expect(first.getAttribute('aria-expanded')).toBe('false');
    fireEvent.click(second);
    expect(screen.queryByTestId('payslip-breakdown')).toBeNull();
  });
});

describe('ConfirmAction', () => {
  it('runs the action only after confirming', async () => {
    const onConfirm = vi.fn();
    wrap(<ConfirmAction title="Duyệt?" description="Không sửa được nữa." onConfirm={onConfirm}><button type="button">Duyệt</button></ConfirmAction>);
    fireEvent.click(screen.getByRole('button', { name: 'Duyệt' }));
    const dialog = await screen.findByRole('alertdialog');
    expect(within(dialog).getByText('Không sửa được nữa.')).toBeTruthy();
    expect(onConfirm).not.toHaveBeenCalled();
    fireEvent.click(within(dialog).getByRole('button', { name: 'Xác nhận' }));
    expect(onConfirm).toHaveBeenCalledOnce();
  });
});

describe('AdjustmentsDialog', () => {
  it('lists adjustments, adds one and deletes one when editable', async () => {
    apiFetch.mockImplementation((url: string, init: RequestInit) => {
      if (init.method === 'GET') return Promise.resolve([adj()]);
      if (init.method === 'POST') return Promise.resolve(adj({ id: 'a3' }));
      return Promise.resolve(undefined);
    });
    wrap(<AdjustmentsDialog period={period()} payslips={[payslip()]} canManage editable />);
    fireEvent.click(screen.getByRole('button', { name: 'Điều chỉnh' }));
    const dialog = await screen.findByRole('dialog');
    await within(dialog).findByText('Thưởng dự án', { exact: false });

    fireEvent.change(within(dialog).getByLabelText('Nhân viên'), { target: { value: 'u1' } });
    fireEvent.change(within(dialog).getByLabelText('Loại'), { target: { value: 'DEDUCTION' } });
    fireEvent.change(within(dialog).getByLabelText(/Số tiền/), { target: { value: '300000' } });
    fireEvent.change(within(dialog).getByLabelText('Lý do'), { target: { value: '  Đi muộn ' } });
    fireEvent.submit(within(dialog).getByRole('form', { name: 'Thêm điều chỉnh' }));
    await waitFor(() => expect(toast.success).toHaveBeenCalled());
    const post = apiFetch.mock.calls.find(([, i]) => i.method === 'POST');
    expect(post?.[0]).toBe('/api/v1/payroll/periods/per-1/adjustments');
    expect(JSON.parse(post?.[1].body)).toEqual({ userId: 'u1', type: 'DEDUCTION', amount: 300000, reason: 'Đi muộn' });

    fireEvent.click(within(dialog).getByRole('button', { name: 'Xoá điều chỉnh của Trần Thị Linh' }));
    await waitFor(() => expect(apiFetch.mock.calls.some(([u, i]) => i.method === 'DELETE' && u === '/api/v1/payroll/adjustments/a1')).toBe(true));
  });

  it('is read-only for a locked period and asks to calculate first when there are no payslips', async () => {
    apiFetch.mockResolvedValue([]);
    const { unmount } = wrap(<AdjustmentsDialog period={period({ status: 'PAID' })} payslips={[payslip()]} canManage editable={false} />);
    fireEvent.click(screen.getByRole('button', { name: 'Điều chỉnh' }));
    const dialog = await screen.findByRole('dialog');
    await within(dialog).findByText('Chưa có điều chỉnh.');
    expect(within(dialog).queryByRole('form')).toBeNull();
    unmount();

    wrap(<AdjustmentsDialog period={period({ status: 'DRAFT' })} payslips={[]} canManage editable />);
    fireEvent.click(screen.getByRole('button', { name: 'Điều chỉnh' }));
    expect(await screen.findByText(/Tính lương trước/)).toBeTruthy();
  });
});
