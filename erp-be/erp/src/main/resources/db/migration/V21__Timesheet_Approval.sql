CREATE TABLE timesheet_submissions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id),
    week_start DATE NOT NULL,
    status VARCHAR(20) NOT NULL CHECK (status IN ('SUBMITTED', 'APPROVED', 'REJECTED')),
    total_hours NUMERIC(7, 2) NOT NULL DEFAULT 0,
    submitted_at TIMESTAMP NOT NULL DEFAULT NOW(),
    reviewed_by UUID REFERENCES users(id),
    reviewed_at TIMESTAMP,
    review_comment VARCHAR(500),
    UNIQUE (user_id, week_start)
);
CREATE INDEX idx_timesheet_submissions_status ON timesheet_submissions(status);

INSERT INTO permissions (id, name, code, description, category, created_at) VALUES
('00000000-0000-0000-0000-000000000225', 'Duyệt timesheet', 'TIMESHEET_APPROVE', 'Duyệt hoặc từ chối timesheet tuần của nhân sự', 'Quản lý Dự án & Kanban', NOW())
ON CONFLICT (code) DO NOTHING;

INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM roles r, permissions p
WHERE r.id IN ('00000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000003')
  AND p.code = 'TIMESHEET_APPROVE'
ON CONFLICT (role_id, permission_id) DO NOTHING;
