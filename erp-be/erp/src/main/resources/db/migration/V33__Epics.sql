-- Jira-style epics: a per-project grouping of issues with a colour and progress roll-up.
CREATE TABLE epics (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    epic_key VARCHAR(30) NOT NULL,
    name VARCHAR(150) NOT NULL,
    description TEXT,
    colour VARCHAR(7) NOT NULL DEFAULT '#7C3AED' CHECK (colour ~ '^#[0-9A-Fa-f]{6}$'),
    status VARCHAR(20) NOT NULL DEFAULT 'OPEN' CHECK (status IN ('OPEN', 'IN_PROGRESS', 'DONE')),
    deleted BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP NOT NULL DEFAULT NOW(),
    UNIQUE (epic_key)
);
CREATE INDEX idx_epics_project ON epics(project_id);

ALTER TABLE issues ADD COLUMN epic_id UUID REFERENCES epics(id) ON DELETE SET NULL;
CREATE INDEX idx_issues_epic ON issues(epic_id);

INSERT INTO permissions (id, name, code, description, category, created_at) VALUES
(gen_random_uuid(), 'Quản lý Epic', 'EPIC_MANAGE', 'Tạo, sửa, xóa Epic và gán hàng loạt issue vào Epic (người sửa được issue vẫn đổi được epic của issue đó, như Jira)', 'Quản lý Dự án & Kanban', NOW())
ON CONFLICT (code) DO NOTHING;

INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM roles r, permissions p
WHERE r.id IN ('00000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000003')
  AND p.code = 'EPIC_MANAGE'
ON CONFLICT (role_id, permission_id) DO NOTHING;
