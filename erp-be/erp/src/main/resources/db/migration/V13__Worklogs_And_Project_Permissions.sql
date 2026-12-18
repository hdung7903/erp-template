-- Phase 3: time tracking (worklogs) per issue, used for timesheets and project cost reports
CREATE TABLE work_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    issue_id UUID NOT NULL REFERENCES issues(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    work_date DATE NOT NULL,
    hours NUMERIC(4, 2) NOT NULL CHECK (hours > 0 AND hours <= 24),
    description VARCHAR(500),
    created_at TIMESTAMP DEFAULT NOW() NOT NULL
);

CREATE INDEX idx_work_logs_issue ON work_logs (issue_id);
CREATE INDEX idx_work_logs_user_date ON work_logs (user_id, work_date);

-- Hourly cost rate per job level (VND), used to estimate project labour cost
ALTER TABLE job_levels ADD COLUMN hourly_rate NUMERIC(12, 2) DEFAULT 0 NOT NULL;

-- New permissions
INSERT INTO permissions (id, name, code, description, category, created_at) VALUES
('00000000-0000-0000-0000-000000000218', 'Ghi nhận giờ làm (Worklog)', 'WORKLOG_LOG', 'Ghi nhận số giờ làm việc vào công việc được giao', 'Quản lý Dự án & Kanban', NOW()),
('00000000-0000-0000-0000-000000000219', 'Xem timesheet toàn dự án', 'TIMESHEET_VIEW_ALL', 'Xem timesheet và báo cáo chi phí nhân công của mọi thành viên dự án', 'Quản lý Dự án & Kanban', NOW())
ON CONFLICT (code) DO NOTHING;

-- ADMIN: everything new
INSERT INTO role_permissions (role_id, permission_id)
SELECT '00000000-0000-0000-0000-000000000001', id FROM permissions
WHERE code IN ('WORKLOG_LOG', 'TIMESHEET_VIEW_ALL')
ON CONFLICT (role_id, permission_id) DO NOTHING;

-- PROJECT_MANAGER: can now create projects, log time and see project timesheets
INSERT INTO role_permissions (role_id, permission_id)
SELECT '00000000-0000-0000-0000-000000000003', id FROM permissions
WHERE code IN ('PROJECT_CREATE', 'WORKLOG_LOG', 'TIMESHEET_VIEW_ALL')
ON CONFLICT (role_id, permission_id) DO NOTHING;

-- DEVELOPER: create issues and log time
INSERT INTO role_permissions (role_id, permission_id)
SELECT '00000000-0000-0000-0000-000000000004', id FROM permissions
WHERE code IN ('ISSUE_CREATE', 'WORKLOG_LOG')
ON CONFLICT (role_id, permission_id) DO NOTHING;

-- HR_MANAGER: log own time
INSERT INTO role_permissions (role_id, permission_id)
SELECT '00000000-0000-0000-0000-000000000002', id FROM permissions
WHERE code IN ('WORKLOG_LOG')
ON CONFLICT (role_id, permission_id) DO NOTHING;

-- Default hourly rates by level code (demo values, editable later)
UPDATE job_levels SET hourly_rate = CASE
    WHEN code ILIKE '%INTERN%' THEN 60000
    WHEN code ILIKE '%JUN%' OR code ILIKE '%FRESH%' THEN 120000
    WHEN code ILIKE '%MID%' THEN 200000
    WHEN code ILIKE '%SEN%' THEN 300000
    WHEN code ILIKE '%LEAD%' OR code ILIKE '%MANAGER%' OR code ILIKE '%PM%' THEN 400000
    ELSE 150000
END;
