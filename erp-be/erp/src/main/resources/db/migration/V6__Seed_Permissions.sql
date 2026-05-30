-- Seed default Permissions
INSERT INTO permissions (id, name, code, description, category, created_at) VALUES
('00000000-0000-0000-0000-000000000101', 'Xem Dashboard hệ thống', 'ADMIN_DASHBOARD', 'Cho phép xem dashboard phân tích tổng hợp hệ thống', 'Quản trị hệ thống', NOW()),
('00000000-0000-0000-0000-000000000102', 'Xem hồ sơ nhân sự', 'HRM_VIEW', 'Cho phép xem chi tiết thông tin hồ sơ nhân sự', 'Nhân sự & Chấm công (HRM)', NOW()),
('00000000-0000-0000-0000-000000000103', 'Tiếp nhận và quản lý nhân sự', 'HRM_WRITE', 'Tạo tài khoản, hợp đồng và quản lý thông tin nhân sự', 'Nhân sự & Chấm công (HRM)', NOW()),
('00000000-0000-0000-0000-000000000104', 'Phê duyệt đơn nghỉ phép chặng cuối (HR)', 'LEAVE_APPROVE', 'Duyệt hoặc bác bỏ đơn xin nghỉ phép chặng cuối', 'Nhân sự & Chấm công (HRM)', NOW()),
('00000000-0000-0000-0000-000000000105', 'Phê duyệt đơn nghỉ phép sơ bộ (PM)', 'LEAVE_APPROVE_PRELIMINARY', 'Xem xét và duyệt sơ bộ đơn nghỉ phép của thành viên dự án', 'Nhân sự & Chấm công (HRM)', NOW())
ON CONFLICT (code) DO NOTHING;

-- Seed role_permissions mappings
-- 1. ADMIN Role ('00000000-0000-0000-0000-000000000001') gets ALL permissions
INSERT INTO role_permissions (role_id, permission_id) VALUES
('00000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000101'),
('00000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000102'),
('00000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000103'),
('00000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000104'),
('00000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000105')
ON CONFLICT (role_id, permission_id) DO NOTHING;

-- 2. HR_MANAGER Role ('00000000-0000-0000-0000-000000000002') gets HRM permissions
INSERT INTO role_permissions (role_id, permission_id) VALUES
('00000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000102'),
('00000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000103'),
('00000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000104')
ON CONFLICT (role_id, permission_id) DO NOTHING;

-- 3. PROJECT_MANAGER Role ('00000000-0000-0000-0000-000000000003') gets LEAVE_APPROVE_PRELIMINARY permission
INSERT INTO role_permissions (role_id, permission_id) VALUES
('00000000-0000-0000-0000-000000000003', '00000000-0000-0000-0000-000000000105')
ON CONFLICT (role_id, permission_id) DO NOTHING;
