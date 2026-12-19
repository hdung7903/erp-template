-- Deleting other users' worklogs is a write action; it must not ride on the read permission TIMESHEET_VIEW_ALL
INSERT INTO permissions (id, name, code, description, category, created_at) VALUES
('00000000-0000-0000-0000-000000000226', 'Quản lý worklog của mọi thành viên', 'WORKLOG_MANAGE_ALL', 'Xóa bản ghi giờ làm của thành viên khác trong các dự án mà mình tham gia', 'Quản lý Dự án & Kanban', NOW())
ON CONFLICT (code) DO NOTHING;

INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM roles r, permissions p
WHERE p.code = 'WORKLOG_MANAGE_ALL' AND r.id IN ('00000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000003')
ON CONFLICT (role_id, permission_id) DO NOTHING;
