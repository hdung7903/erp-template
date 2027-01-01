-- Maker-checker for payroll: remember who last calculated a period so a different person approves it.
ALTER TABLE payroll_periods ADD COLUMN calculated_by VARCHAR(100);
