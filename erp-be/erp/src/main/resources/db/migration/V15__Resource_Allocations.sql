CREATE TABLE allocations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id),
    project_id UUID NOT NULL REFERENCES projects(id),
    percent INT NOT NULL CHECK (percent BETWEEN 1 AND 100),
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    role VARCHAR(50),
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    CHECK (end_date >= start_date)
);
CREATE INDEX idx_allocations_user ON allocations(user_id, start_date, end_date);
CREATE INDEX idx_allocations_project ON allocations(project_id);

INSERT INTO permissions (id, name, code, description, category, created_at) VALUES
('00000000-0000-0000-0000-000000000220', 'Xem kế hoạch nguồn lực', 'RESOURCE_VIEW', 'Xem phân bổ và mức độ sử dụng nhân sự', 'Quản lý Dự án & Kanban', NOW()),
('00000000-0000-0000-0000-000000000221', 'Quản lý phân bổ nguồn lực', 'RESOURCE_MANAGE', 'Tạo và xoá phân bổ nhân sự vào dự án', 'Quản lý Dự án & Kanban', NOW())
ON CONFLICT (code) DO NOTHING;

INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM roles r, permissions p
WHERE r.id IN ('00000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000003')
  AND p.code IN ('RESOURCE_VIEW', 'RESOURCE_MANAGE')
ON CONFLICT (role_id, permission_id) DO NOTHING;

INSERT INTO role_permissions (role_id, permission_id)
SELECT '00000000-0000-0000-0000-000000000002', id FROM permissions WHERE code = 'RESOURCE_VIEW'
ON CONFLICT (role_id, permission_id) DO NOTHING;
