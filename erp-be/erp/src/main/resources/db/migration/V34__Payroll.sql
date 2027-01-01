-- Payroll (bảng lương): configurable settings, monthly periods, payslips and manual adjustments.
--
-- LEGAL DEFAULTS (as of 2027-01): employee insurance rates BHXH 8% / BHYT 1.5% / BHTN 1%; family
-- deductions 15.500.000 + 6.200.000 per dependent (Nghị quyết 110/2025/UBTVQH15, from tax year 2026);
-- the 5-bracket salary PIT schedule of Luật Thuế TNCN 109/2025/QH15; lương cơ sở 2.530.000 from
-- 2026-07-01 (Nghị định 161/2026/NĐ-CP); region I minimum wage 5.310.000 from 2026-01-01 (Nghị định
-- 293/2025/NĐ-CP). Taken from secondary sources, not the official gazette. HR MUST verify every value in
-- Settings > Payroll before the first real run, and update them whenever the rules change.

CREATE TABLE payroll_settings (
    id UUID PRIMARY KEY,
    standard_days_mode VARCHAR(20) NOT NULL DEFAULT 'WEEKDAYS'
        CHECK (standard_days_mode IN ('WEEKDAYS', 'MON_TO_SAT', 'FIXED')),
    fixed_standard_days NUMERIC(4, 1) NOT NULL DEFAULT 22 CHECK (fixed_standard_days > 0 AND fixed_standard_days <= 31),
    require_timekeeping BOOLEAN NOT NULL DEFAULT TRUE,
    unpaid_leave_types VARCHAR(200) NOT NULL DEFAULT 'UNPAID,SICK,MATERNITY',
    social_insurance_rate NUMERIC(6, 4) NOT NULL CHECK (social_insurance_rate >= 0 AND social_insurance_rate < 1),
    health_insurance_rate NUMERIC(6, 4) NOT NULL CHECK (health_insurance_rate >= 0 AND health_insurance_rate < 1),
    unemployment_insurance_rate NUMERIC(6, 4) NOT NULL CHECK (unemployment_insurance_rate >= 0 AND unemployment_insurance_rate < 1),
    social_insurance_cap NUMERIC(15, 0) NOT NULL CHECK (social_insurance_cap >= 0),
    unemployment_insurance_cap NUMERIC(15, 0) NOT NULL CHECK (unemployment_insurance_cap >= 0),
    insurance_unpaid_days_threshold NUMERIC(4, 1) NOT NULL DEFAULT 14 CHECK (insurance_unpaid_days_threshold >= 0),
    personal_deduction NUMERIC(15, 0) NOT NULL CHECK (personal_deduction >= 0),
    dependent_deduction NUMERIC(15, 0) NOT NULL CHECK (dependent_deduction >= 0),
    updated_at TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_by VARCHAR(100)
);

CREATE TABLE payroll_tax_brackets (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    sort_order INT NOT NULL,
    upper_bound NUMERIC(15, 0) CHECK (upper_bound IS NULL OR upper_bound > 0),
    rate NUMERIC(6, 4) NOT NULL CHECK (rate >= 0 AND rate < 1),
    UNIQUE (sort_order)
);

CREATE TABLE payroll_employee_profiles (
    user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    dependents INT NOT NULL DEFAULT 0 CHECK (dependents >= 0 AND dependents <= 20),
    updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE payroll_periods (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    period_year INT NOT NULL CHECK (period_year BETWEEN 2000 AND 2100),
    period_month INT NOT NULL CHECK (period_month BETWEEN 1 AND 12),
    status VARCHAR(20) NOT NULL DEFAULT 'DRAFT' CHECK (status IN ('DRAFT', 'CALCULATED', 'APPROVED', 'PAID')),
    settings_snapshot TEXT,
    calculated_at TIMESTAMP,
    approved_at TIMESTAMP,
    approved_by VARCHAR(100),
    paid_at TIMESTAMP,
    paid_by VARCHAR(100),
    created_by VARCHAR(100),
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    UNIQUE (period_year, period_month)
);

CREATE TABLE payroll_adjustments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    period_id UUID NOT NULL REFERENCES payroll_periods(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    adjustment_type VARCHAR(20) NOT NULL CHECK (adjustment_type IN ('BONUS', 'DEDUCTION')),
    amount NUMERIC(15, 0) NOT NULL CHECK (amount > 0),
    reason VARCHAR(255) NOT NULL,
    created_by VARCHAR(100),
    created_at TIMESTAMP NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_payroll_adjustments_period ON payroll_adjustments(period_id);

CREATE TABLE payslips (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    period_id UUID NOT NULL REFERENCES payroll_periods(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    employee_name VARCHAR(100) NOT NULL,
    employee_email VARCHAR(100) NOT NULL,
    department_name VARCHAR(100),
    contract_code VARCHAR(50),
    base_salary NUMERIC(15, 0) NOT NULL,
    standard_days NUMERIC(5, 2) NOT NULL,
    worked_days NUMERIC(5, 2) NOT NULL,
    paid_leave_days NUMERIC(5, 2) NOT NULL,
    unpaid_leave_days NUMERIC(5, 2) NOT NULL,
    payable_days NUMERIC(5, 2) NOT NULL,
    prorated_salary NUMERIC(15, 0) NOT NULL,
    allowance_total NUMERIC(15, 0) NOT NULL,
    bonus_total NUMERIC(15, 0) NOT NULL,
    deduction_total NUMERIC(15, 0) NOT NULL,
    gross_income NUMERIC(15, 0) NOT NULL,
    insurance_salary NUMERIC(15, 0) NOT NULL,
    social_insurance NUMERIC(15, 0) NOT NULL,
    health_insurance NUMERIC(15, 0) NOT NULL,
    unemployment_insurance NUMERIC(15, 0) NOT NULL,
    dependents INT NOT NULL,
    family_deduction NUMERIC(15, 0) NOT NULL,
    taxable_income NUMERIC(15, 0) NOT NULL,
    assessable_income NUMERIC(15, 0) NOT NULL,
    personal_income_tax NUMERIC(15, 0) NOT NULL,
    net_pay NUMERIC(15, 0) NOT NULL,
    details TEXT,
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    UNIQUE (period_id, user_id)
);
CREATE INDEX idx_payslips_user ON payslips(user_id);

-- Defaults (HR must verify, see header). Caps: 20 x lương cơ sở (2.530.000) for BHXH/BHYT and
-- 20 x region I minimum wage (5.310.000) for BHTN.
INSERT INTO payroll_settings (id, standard_days_mode, fixed_standard_days, require_timekeeping, unpaid_leave_types,
        social_insurance_rate, health_insurance_rate, unemployment_insurance_rate,
        social_insurance_cap, unemployment_insurance_cap, insurance_unpaid_days_threshold,
        personal_deduction, dependent_deduction, updated_by)
VALUES ('00000000-0000-0000-0000-00000000a001', 'WEEKDAYS', 22, TRUE, 'UNPAID,SICK,MATERNITY',
        0.0800, 0.0150, 0.0100,
        50600000, 106200000, 14,
        15500000, 6200000, 'SYSTEM');

-- Monthly progressive PIT schedule for salary income (5 brackets); NULL upper bound = no limit.
INSERT INTO payroll_tax_brackets (sort_order, upper_bound, rate) VALUES
(1, 10000000, 0.0500),
(2, 30000000, 0.1000),
(3, 60000000, 0.2000),
(4, 100000000, 0.3000),
(5, NULL, 0.3500);

INSERT INTO permissions (id, name, code, description, category, created_at) VALUES
(gen_random_uuid(), 'Xem bảng lương', 'PAYROLL_VIEW', 'Xem mọi kỳ lương, phiếu lương, cấu hình lương và xuất Excel', 'Nhân sự & Chấm công (HRM)', NOW()),
(gen_random_uuid(), 'Quản lý bảng lương', 'PAYROLL_MANAGE', 'Tạo kỳ lương, tính lương, điều chỉnh, duyệt, đánh dấu đã trả và sửa cấu hình lương', 'Nhân sự & Chấm công (HRM)', NOW())
ON CONFLICT (code) DO NOTHING;

-- ADMIN and HR_MANAGER
INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM roles r, permissions p
WHERE r.id IN ('00000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000002')
  AND p.code IN ('PAYROLL_VIEW', 'PAYROLL_MANAGE')
ON CONFLICT (role_id, permission_id) DO NOTHING;
