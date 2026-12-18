CREATE TABLE releases (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    project_id UUID NOT NULL REFERENCES projects(id),
    version VARCHAR(50) NOT NULL,
    name VARCHAR(200),
    description TEXT,
    release_date DATE,
    status VARCHAR(20) NOT NULL DEFAULT 'PLANNED' CHECK (status IN ('PLANNED', 'RELEASED')),
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    UNIQUE (project_id, version)
);

CREATE TABLE release_issues (
    release_id UUID NOT NULL REFERENCES releases(id) ON DELETE CASCADE,
    issue_id UUID NOT NULL REFERENCES issues(id),
    PRIMARY KEY (release_id, issue_id)
);
CREATE INDEX idx_release_issues_issue ON release_issues(issue_id);

INSERT INTO permissions (id, name, code, description, category, created_at) VALUES
('00000000-0000-0000-0000-000000000224', 'Quản lý phát hành (Release)', 'RELEASE_MANAGE', 'Tạo release, gán issue và công bố release notes', 'Quản lý Dự án & Kanban', NOW())
ON CONFLICT (code) DO NOTHING;

INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM roles r, permissions p
WHERE r.id IN ('00000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000003')
  AND p.code = 'RELEASE_MANAGE'
ON CONFLICT (role_id, permission_id) DO NOTHING;
