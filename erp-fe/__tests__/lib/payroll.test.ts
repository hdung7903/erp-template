import { describe, it, expect } from 'vitest';
import {
  allowedActions, formBrackets, formToRequest, formatDays, formatVnd, fromPercent, isLocked, matchesEmployee,
  parseMonthInput, periodLabel, settingsToForm, STATUS_KEY, suggestNextPeriod, toMonthInput, toPercent,
  validateBrackets, warningKey, type SettingsShape, preparedBy } from '@/lib/payroll';

const settings: SettingsShape = {
  standardDaysMode: 'WEEKDAYS',
  fixedStandardDays: 22,
  requireTimekeeping: true,
  unpaidLeaveTypes: ['UNPAID', 'SICK'],
  socialInsuranceRate: 0.08,
  healthInsuranceRate: 0.015,
  unemploymentInsuranceRate: 0.01,
  socialInsuranceCap: 46_800_000,
  unemploymentInsuranceCap: 99_200_000,
  insuranceUnpaidDaysThreshold: 14,
  personalDeduction: 11_000_000,
  dependentDeduction: 4_400_000,
  taxBrackets: [
    { upperBound: 5_000_000, rate: 0.05 },
    { upperBound: 10_000_000, rate: 0.1 },
    { upperBound: null, rate: 0.35 },
  ],
};

describe('period state helpers', () => {
  it('mirrors the backend state machine', () => {
    expect(allowedActions('DRAFT')).toEqual(['calculate', 'adjust', 'delete']);
    expect(allowedActions('CALCULATED')).toEqual(['calculate', 'adjust', 'approve', 'reopen']);
    expect(allowedActions('APPROVED')).toEqual(['pay']);
    expect(allowedActions('PAID')).toEqual([]);
    expect(allowedActions('BOGUS' as never)).toEqual([]);
  });

  it('locks approved and paid periods only', () => {
    expect(isLocked('DRAFT')).toBe(false);
    expect(isLocked('CALCULATED')).toBe(false);
    expect(isLocked('APPROVED')).toBe(true);
    expect(isLocked('PAID')).toBe(true);
    expect(STATUS_KEY.PAID).toBe('payroll.status.PAID');
  });
});

describe('formatting', () => {
  it('labels periods as MM/YYYY', () => {
    expect(periodLabel(2027, 3)).toBe('03/2027');
    expect(periodLabel(2026, 12)).toBe('12/2026');
  });

  it('formats VND without decimals and dashes missing values', () => {
    const s = formatVnd(20_000_000);
    expect(s.replace(/\D/g, '')).toBe('20000000');
    expect(s).toContain('₫');
    expect(formatVnd(null)).toBe('-');
    expect(formatVnd(undefined)).toBe('-');
    expect(formatVnd(Number.NaN)).toBe('-');
  });

  it('formats day counts with up to two decimals', () => {
    expect(formatDays(21.5)).toBe('21.5');
    expect(formatDays(22)).toBe('22');
    expect(formatDays(1 / 3)).toBe('0.33');
    expect(formatDays(null)).toBe('0');
  });

  it('converts rates to percents and back without float noise', () => {
    expect(toPercent(0.015)).toBe(1.5);
    expect(toPercent(0.08)).toBe(8);
    expect(toPercent(null)).toBe(0);
    expect(fromPercent(1.5)).toBe(0.015);
    expect(fromPercent('10,5')).toBe(0.105);
    expect(fromPercent('8')).toBe(0.08);
  });

  it('maps known warning codes only', () => {
    expect(warningKey('NO_INSURANCE_UNPAID_DAYS')).toBe('payroll.warning.noInsurance');
    expect(warningKey('NEGATIVE_NET_PAY')).toBe('payroll.warning.negativeNet');
    expect(warningKey('NO_INSURANCE_PROBATION')).toBe('payroll.warning.noInsuranceProbation');
    expect(warningKey('NO_TIMEKEEPING')).toBe('payroll.warning.noTimekeeping');
    expect(warningKey('SOMETHING_ELSE')).toBeNull();
  });
});

describe('period month helpers', () => {
  it('suggests the month after the latest period, rolling the year', () => {
    const today = new Date(2027, 0, 15);
    expect(suggestNextPeriod([], today)).toEqual({ year: 2027, month: 1 });
    expect(suggestNextPeriod([{ year: 2026, month: 11 }, { year: 2026, month: 12 }], today)).toEqual({ year: 2027, month: 1 });
    expect(suggestNextPeriod([{ year: 2027, month: 2 }, { year: 2026, month: 12 }], today)).toEqual({ year: 2027, month: 3 });
  });

  it('parses and prints <input type="month"> values', () => {
    expect(parseMonthInput('2027-02')).toEqual({ year: 2027, month: 2 });
    expect(parseMonthInput('2027-13')).toBeNull();
    expect(parseMonthInput('2027-00')).toBeNull();
    expect(parseMonthInput('')).toBeNull();
    expect(parseMonthInput('02/2027')).toBeNull();
    expect(toMonthInput({ year: 2027, month: 2 })).toBe('2027-02');
  });
});

describe('validateBrackets', () => {
  it('accepts an increasing schedule with an open last bracket', () => {
    expect(validateBrackets([{ upperBound: 5e6, ratePct: 5 }, { upperBound: null, ratePct: 35 }])).toBeNull();
    expect(validateBrackets([{ upperBound: null, ratePct: 10 }])).toBeNull();
  });

  it('rejects every malformed schedule with a specific message', () => {
    expect(validateBrackets([])).toBe('payroll.settings.errNoBracket');
    expect(validateBrackets([{ upperBound: null, ratePct: 100 }])).toBe('payroll.settings.errRate');
    expect(validateBrackets([{ upperBound: null, ratePct: -1 }])).toBe('payroll.settings.errRate');
    expect(validateBrackets([{ upperBound: null, ratePct: Number.NaN }])).toBe('payroll.settings.errRate');
    expect(validateBrackets([{ upperBound: null, ratePct: 5 }, { upperBound: null, ratePct: 10 }])).toBe('payroll.settings.errOpenNotLast');
    expect(validateBrackets([{ upperBound: 5e6, ratePct: 5 }])).toBe('payroll.settings.errLastOpen');
    expect(validateBrackets([
      { upperBound: 5e6, ratePct: 5 }, { upperBound: 5e6, ratePct: 10 }, { upperBound: null, ratePct: 20 },
    ])).toBe('payroll.settings.errIncreasing');
    expect(validateBrackets([{ upperBound: 0, ratePct: 5 }, { upperBound: null, ratePct: 10 }])).toBe('payroll.settings.errIncreasing');
  });
});

describe('matchesEmployee', () => {
  const p = { employeeName: 'Nguyễn Văn Đức', employeeEmail: 'duc.nguyen@erp.local' };
  it('matches name or email ignoring case and accents', () => {
    expect(matchesEmployee(p, '')).toBe(true);
    expect(matchesEmployee(p, '  ')).toBe(true);
    expect(matchesEmployee(p, 'duc')).toBe(true);
    expect(matchesEmployee(p, 'NGUYEN VAN')).toBe(true);
    expect(matchesEmployee(p, 'erp.local')).toBe(true);
    expect(matchesEmployee(p, 'linh')).toBe(false);
  });
});

describe('settings form conversion', () => {
  it('round-trips API settings through the form', () => {
    const form = settingsToForm(settings);
    expect(form.si).toBe('8');
    expect(form.hi).toBe('1.5');
    expect(form.unpaidLeaveTypes).toBe('UNPAID, SICK');
    expect(form.brackets[2]).toEqual({ upperBound: '', ratePct: '35' });
    const req = formToRequest(form);
    expect(req.socialInsuranceRate).toBe(0.08);
    expect(req.healthInsuranceRate).toBe(0.015);
    expect(req.unemploymentInsuranceRate).toBe(0.01);
    expect(req.socialInsuranceCap).toBe(46_800_000);
    expect(req.unpaidLeaveTypes).toEqual(['UNPAID', 'SICK']);
    expect(req.taxBrackets).toEqual([
      { upperBound: 5_000_000, rate: 0.05 },
      { upperBound: 10_000_000, rate: 0.1 },
      { upperBound: undefined, rate: 0.35 },
    ]);
  });

  it('normalises leave types and falls back to WEEKDAYS for an unknown mode', () => {
    const form = settingsToForm({ ...settings, standardDaysMode: 'WHATEVER' });
    expect(form.standardDaysMode).toBe('WEEKDAYS');
    const req = formToRequest({ ...form, unpaidLeaveTypes: ' unpaid, ,Sick,UNPAID ' });
    expect(req.unpaidLeaveTypes).toEqual(['UNPAID', 'SICK']);
  });

  it('reads bracket inputs as numbers, blank bound as open-ended', () => {
    const form = settingsToForm(settings);
    expect(formBrackets({ ...form, brackets: [{ upperBound: ' ', ratePct: '2,5' }] })).toEqual([{ upperBound: null, ratePct: 2.5 }]);
  });
});

describe('preparedBy (maker-checker)', () => {
  const period = { calculatedBy: 'HR@x.vn' };
  it('blocks whoever calculated the period, ignoring case', () => {
    expect(preparedBy(period, [], 'hr@x.vn')).toBe(true);
  });
  it('blocks whoever entered an adjustment', () => {
    expect(preparedBy({ calculatedBy: 'a@x.vn' }, [{ createdBy: 'b@x.vn' }], 'b@x.vn')).toBe(true);
  });
  it('lets another manager approve', () => {
    expect(preparedBy(period, [{ createdBy: 'a@x.vn' }], 'boss@x.vn')).toBe(false);
  });
  it('does nothing without a signed-in email', () => {
    expect(preparedBy(period, [], undefined)).toBe(false);
  });
});
