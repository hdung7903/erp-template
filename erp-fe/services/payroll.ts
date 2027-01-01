'use client';

import { apiDownload, apiFetch } from '@/lib/api-client';
import type { Require, Schemas } from '@/types/api';
import type { PeriodStatus } from '@/lib/payroll';

export type PayrollTotalsDto = Required<Schemas['PayrollTotalsDto']>;

export type PayrollPeriodDto = Omit<
  Require<Schemas['PayrollPeriodDto'], 'id' | 'year' | 'month' | 'createdAt'>,
  'status' | 'totals'
> & { status: PeriodStatus; totals: PayrollTotalsDto };

export type PayrollAdjustmentDto = Require<
  Schemas['PayrollAdjustmentDto'],
  'id' | 'periodId' | 'userId' | 'employeeName' | 'amount' | 'reason'
> & { type: 'BONUS' | 'DEDUCTION' };

export type PayslipLineDto = Require<Schemas['PayslipLineDto'], 'name' | 'amount'>;
export type PayslipSegmentDto = Require<Schemas['PayslipSegmentDto'], 'from' | 'to' | 'basicSalary' | 'payableDays' | 'amount'>;
export type PayslipTaxSliceDto = Require<Schemas['PayslipTaxSliceDto'], 'from' | 'rate' | 'taxableAmount' | 'tax'>;

type PayslipMoney =
  | 'baseSalary' | 'standardDays' | 'workedDays' | 'paidLeaveDays' | 'unpaidLeaveDays' | 'payableDays'
  | 'proratedSalary' | 'allowanceTotal' | 'bonusTotal' | 'deductionTotal' | 'grossIncome' | 'insuranceSalary'
  | 'socialInsurance' | 'healthInsurance' | 'unemploymentInsurance' | 'insuranceTotal' | 'dependents'
  | 'familyDeduction' | 'taxableIncome' | 'assessableIncome' | 'personalIncomeTax' | 'netPay';

export type PayslipDto = Omit<
  Require<Schemas['PayslipDto'], 'id' | 'periodId' | 'year' | 'month' | 'userId' | 'employeeName' | 'employeeEmail' | PayslipMoney>,
  'periodStatus' | 'allowances' | 'segments' | 'taxSlices' | 'adjustments' | 'warnings'
> & {
  periodStatus: PeriodStatus;
  allowances: PayslipLineDto[];
  segments: PayslipSegmentDto[];
  taxSlices: PayslipTaxSliceDto[];
  adjustments: PayrollAdjustmentDto[];
  warnings: string[];
};

export type TaxBracketDto = Schemas['TaxBracketDto'];
export type PayrollSettingsDto = Require<
  Schemas['PayrollSettingsDto'],
  | 'standardDaysMode' | 'fixedStandardDays' | 'requireTimekeeping' | 'unpaidLeaveTypes' | 'socialInsuranceRate'
  | 'healthInsuranceRate' | 'unemploymentInsuranceRate' | 'socialInsuranceCap' | 'unemploymentInsuranceCap'
  | 'insuranceUnpaidDaysThreshold' | 'personalDeduction' | 'dependentDeduction' | 'taxBrackets'
>;
export type UpdatePayrollSettingsRequest = Schemas['UpdatePayrollSettingsRequest'];
export type CreatePayrollAdjustmentRequest = Schemas['CreatePayrollAdjustmentRequest'];
export type PayrollEmployeeDto = Require<Schemas['PayrollEmployeeDto'], 'userId' | 'fullName' | 'email' | 'dependents'>;

const P = '/api/v1/payroll';

export const payrollService = {
  getSettings: () => apiFetch<PayrollSettingsDto>(`${P}/settings`, { method: 'GET' }),
  updateSettings: (r: UpdatePayrollSettingsRequest) =>
    apiFetch<PayrollSettingsDto>(`${P}/settings`, { method: 'PUT', body: JSON.stringify(r) }),

  getEmployees: () => apiFetch<PayrollEmployeeDto[]>(`${P}/employees`, { method: 'GET' }),
  updateDependents: (userId: string, dependents: number) =>
    apiFetch<PayrollEmployeeDto>(`${P}/employees/${userId}/dependents`, { method: 'PUT', body: JSON.stringify({ dependents }) }),

  getPeriods: () => apiFetch<PayrollPeriodDto[]>(`${P}/periods`, { method: 'GET' }),
  createPeriod: (year: number, month: number) =>
    apiFetch<PayrollPeriodDto>(`${P}/periods`, { method: 'POST', body: JSON.stringify({ year, month }) }),
  deletePeriod: (id: string) => apiFetch<void>(`${P}/periods/${id}`, { method: 'DELETE' }),
  calculate: (id: string) => apiFetch<PayrollPeriodDto>(`${P}/periods/${id}/calculate`, { method: 'POST' }),
  reopen: (id: string) => apiFetch<PayrollPeriodDto>(`${P}/periods/${id}/reopen`, { method: 'POST' }),
  approve: (id: string) => apiFetch<PayrollPeriodDto>(`${P}/periods/${id}/approve`, { method: 'POST' }),
  markPaid: (id: string) => apiFetch<PayrollPeriodDto>(`${P}/periods/${id}/pay`, { method: 'POST' }),
  getPayslips: (id: string) => apiFetch<PayslipDto[]>(`${P}/periods/${id}/payslips`, { method: 'GET' }),
  exportPeriod: (id: string) => apiDownload(`${P}/periods/${id}/export.xlsx`, 'payroll.xlsx'),

  getAdjustments: (id: string) => apiFetch<PayrollAdjustmentDto[]>(`${P}/periods/${id}/adjustments`, { method: 'GET' }),
  addAdjustment: (id: string, r: CreatePayrollAdjustmentRequest) =>
    apiFetch<PayrollAdjustmentDto>(`${P}/periods/${id}/adjustments`, { method: 'POST', body: JSON.stringify(r) }),
  deleteAdjustment: (adjustmentId: string) => apiFetch<void>(`${P}/adjustments/${adjustmentId}`, { method: 'DELETE' }),

  getMyPayslips: () => apiFetch<PayslipDto[]>(`${P}/me/payslips`, { method: 'GET' }),
  downloadPayslip: (id: string) => apiDownload(`${P}/payslips/${id}/pdf`, 'payslip.pdf'),
};
