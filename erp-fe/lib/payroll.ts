/**
 * Pure payroll helpers shared by the HR payroll pages and "My payslips". The server is the source of
 * truth for every amount and every allowed transition; these helpers only decide what to show.
 */
import type { MessageKey } from '@/lib/i18n/messages';

export type PeriodStatus = 'DRAFT' | 'CALCULATED' | 'APPROVED' | 'PAID';
export type PeriodAction = 'calculate' | 'reopen' | 'approve' | 'pay' | 'delete' | 'adjust';

const ACTIONS: Record<PeriodStatus, PeriodAction[]> = {
  DRAFT: ['calculate', 'adjust', 'delete'],
  CALCULATED: ['calculate', 'adjust', 'approve', 'reopen'],
  APPROVED: ['pay'],
  PAID: [],
};

/** Transitions the backend accepts from a status (mirror of PayrollService). */
export function allowedActions(status: PeriodStatus): PeriodAction[] {
  return ACTIONS[status] ?? [];
}

/**
 * Maker-checker (mirrors the backend): whoever last calculated the period or entered one of its
 * adjustments cannot approve it.
 */
export function preparedBy(
  period: { calculatedBy?: string | null },
  adjustments: { createdBy?: string | null }[],
  email: string | null | undefined,
): boolean {
  if (!email) return false;
  const me = email.toLowerCase();
  return period.calculatedBy?.toLowerCase() === me || adjustments.some((a) => a.createdBy?.toLowerCase() === me);
}

/** Approved and paid periods can no longer change. */
export function isLocked(status: PeriodStatus): boolean {
  return status === 'APPROVED' || status === 'PAID';
}

export const STATUS_KEY: Record<PeriodStatus, MessageKey> = {
  DRAFT: 'payroll.status.DRAFT',
  CALCULATED: 'payroll.status.CALCULATED',
  APPROVED: 'payroll.status.APPROVED',
  PAID: 'payroll.status.PAID',
};

export const STATUS_CLASS: Record<PeriodStatus, string> = {
  DRAFT: 'bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300',
  CALCULATED: 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300',
  APPROVED: 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300',
  PAID: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300',
};

export function periodLabel(year: number, month: number): string {
  return `${String(month).padStart(2, '0')}/${year}`;
}

/** Whole VND, vi-VN grouping: 20.000.000 ₫. */
export function formatVnd(v: number | null | undefined): string {
  if (v == null || Number.isNaN(Number(v))) return '-';
  return Number(v).toLocaleString('vi-VN', { style: 'currency', currency: 'VND', maximumFractionDigits: 0 });
}

/** Day counts keep up to two decimals (half days), without trailing zeros. */
export function formatDays(v: number | null | undefined): string {
  if (v == null) return '0';
  return String(Math.round(Number(v) * 100) / 100);
}

/** 0.015 -> 1.5 (percent, for inputs and display). */
export function toPercent(rate: number | null | undefined): number {
  if (rate == null) return 0;
  return Math.round(Number(rate) * 1_000_000) / 10_000;
}

/** 1.5 -> 0.015 (decimal rate, for the API). */
export function fromPercent(pct: number | string): number {
  const n = typeof pct === 'string' ? Number(pct.replace(',', '.')) : pct;
  return Math.round(n * 10_000) / 1_000_000;
}

/** Month suggested for a new period: the month after the latest one, or the current month. */
export function suggestNextPeriod(periods: { year: number; month: number }[], today: Date = new Date()): { year: number; month: number } {
  if (periods.length === 0) return { year: today.getFullYear(), month: today.getMonth() + 1 };
  const latest = periods.reduce((a, b) => (b.year * 12 + b.month > a.year * 12 + a.month ? b : a));
  return latest.month === 12 ? { year: latest.year + 1, month: 1 } : { year: latest.year, month: latest.month + 1 };
}

/** "2027-02" <-> {year, month} for <input type="month">. */
export function parseMonthInput(v: string): { year: number; month: number } | null {
  const m = /^(\d{4})-(\d{2})$/.exec(v);
  if (!m) return null;
  const month = Number(m[2]);
  return month >= 1 && month <= 12 ? { year: Number(m[1]), month } : null;
}

export function toMonthInput(p: { year: number; month: number }): string {
  return `${p.year}-${String(p.month).padStart(2, '0')}`;
}

export interface BracketRow {
  upperBound: number | null;
  ratePct: number;
}

/** Same rule as the backend: increasing upper bounds, only the last bracket open-ended, rates 0-99%. */
export function validateBrackets(rows: BracketRow[]): MessageKey | null {
  if (rows.length === 0) return 'payroll.settings.errNoBracket';
  let previous = 0;
  for (let i = 0; i < rows.length; i++) {
    const r = rows[i];
    const last = i === rows.length - 1;
    if (!(r.ratePct >= 0 && r.ratePct < 100)) return 'payroll.settings.errRate';
    if (r.upperBound == null) {
      if (!last) return 'payroll.settings.errOpenNotLast';
      continue;
    }
    if (last) return 'payroll.settings.errLastOpen';
    if (!(r.upperBound > previous)) return 'payroll.settings.errIncreasing';
    previous = r.upperBound;
  }
  return null;
}

const WARNING_KEY: Record<string, MessageKey> = {
  NO_INSURANCE_UNPAID_DAYS: 'payroll.warning.noInsurance',
  NO_INSURANCE_PROBATION: 'payroll.warning.noInsuranceProbation',
  NEGATIVE_NET_PAY: 'payroll.warning.negativeNet',
  NO_TIMEKEEPING: 'payroll.warning.noTimekeeping',
  ALLOWANCES_UNREADABLE: 'payroll.warning.allowancesUnreadable',
  ALLOWANCE_SKIPPED: 'payroll.warning.allowanceSkipped',
};

export function warningKey(code: string): MessageKey | null {
  return WARNING_KEY[code] ?? null;
}

/** Filter the review table by employee name or email (case and accent insensitive). */
export function matchesEmployee(p: { employeeName: string; employeeEmail: string }, query: string): boolean {
  const norm = (s: string) => s.normalize('NFD').replace(/\p{Diacritic}/gu, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();
  const q = norm(query.trim());
  return q === '' || norm(p.employeeName).includes(q) || norm(p.employeeEmail).includes(q);
}

export type StandardDaysMode = 'WEEKDAYS' | 'MON_TO_SAT' | 'FIXED';

/** Payroll settings as the API sends and accepts them (rates are decimals, 0.08 = 8%). */
export interface SettingsShape {
  standardDaysMode: string;
  fixedStandardDays: number;
  requireTimekeeping: boolean;
  unpaidLeaveTypes: string[];
  socialInsuranceRate: number;
  healthInsuranceRate: number;
  unemploymentInsuranceRate: number;
  socialInsuranceCap: number;
  unemploymentInsuranceCap: number;
  insuranceUnpaidDaysThreshold: number;
  personalDeduction: number;
  dependentDeduction: number;
  taxBrackets: { upperBound?: number | null; rate: number }[];
}

/** Editable form state: every input is a string, rates are percents. */
export interface SettingsForm {
  standardDaysMode: StandardDaysMode;
  fixedStandardDays: string;
  requireTimekeeping: boolean;
  unpaidLeaveTypes: string;
  si: string;
  hi: string;
  ui: string;
  siCap: string;
  uiCap: string;
  threshold: string;
  personal: string;
  dependent: string;
  brackets: { upperBound: string; ratePct: string }[];
}

export function settingsToForm(s: SettingsShape): SettingsForm {
  const mode = (['WEEKDAYS', 'MON_TO_SAT', 'FIXED'] as const).find((m) => m === s.standardDaysMode) ?? 'WEEKDAYS';
  return {
    standardDaysMode: mode,
    fixedStandardDays: String(s.fixedStandardDays),
    requireTimekeeping: s.requireTimekeeping,
    unpaidLeaveTypes: s.unpaidLeaveTypes.join(', '),
    si: String(toPercent(s.socialInsuranceRate)),
    hi: String(toPercent(s.healthInsuranceRate)),
    ui: String(toPercent(s.unemploymentInsuranceRate)),
    siCap: String(s.socialInsuranceCap),
    uiCap: String(s.unemploymentInsuranceCap),
    threshold: String(s.insuranceUnpaidDaysThreshold),
    personal: String(s.personalDeduction),
    dependent: String(s.dependentDeduction),
    brackets: s.taxBrackets.map((b) => ({
      upperBound: b.upperBound == null ? '' : String(b.upperBound),
      ratePct: String(toPercent(b.rate)),
    })),
  };
}

export function formBrackets(f: SettingsForm): BracketRow[] {
  return f.brackets.map((b) => ({
    upperBound: b.upperBound.trim() === '' ? null : Number(b.upperBound),
    ratePct: Number(b.ratePct.replace(',', '.')),
  }));
}

export function formToRequest(f: SettingsForm): Omit<SettingsShape, 'taxBrackets'> & { taxBrackets: { upperBound?: number; rate: number }[] } {
  return {
    standardDaysMode: f.standardDaysMode,
    fixedStandardDays: Number(f.fixedStandardDays),
    requireTimekeeping: f.requireTimekeeping,
    unpaidLeaveTypes: Array.from(new Set(
      f.unpaidLeaveTypes.split(',').map((s) => s.trim().toUpperCase()).filter((s) => s !== ''),
    )),
    socialInsuranceRate: fromPercent(f.si),
    healthInsuranceRate: fromPercent(f.hi),
    unemploymentInsuranceRate: fromPercent(f.ui),
    socialInsuranceCap: Number(f.siCap),
    unemploymentInsuranceCap: Number(f.uiCap),
    insuranceUnpaidDaysThreshold: Number(f.threshold),
    personalDeduction: Number(f.personal),
    dependentDeduction: Number(f.dependent),
    taxBrackets: formBrackets(f).map((b) => ({ upperBound: b.upperBound ?? undefined, rate: fromPercent(b.ratePct) })),
  };
}
