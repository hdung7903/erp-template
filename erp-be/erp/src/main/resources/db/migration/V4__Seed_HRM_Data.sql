-- 1. Seed Roles
INSERT INTO roles (id, name, description, created_at) VALUES
('00000000-0000-0000-0000-000000000001', 'ADMIN', 'Ban Giám Đốc / Quản trị hệ thống', NOW()),
('00000000-0000-0000-0000-000000000002', 'HR_MANAGER', 'Quản lý Nhân sự', NOW()),
('00000000-0000-0000-0000-000000000003', 'PROJECT_MANAGER', 'Quản lý Dự án (PM / Scrum Master)', NOW()),
('00000000-0000-0000-0000-000000000004', 'DEVELOPER', 'Thành viên Dự án (Developer / Tester)', NOW())
ON CONFLICT (name) DO UPDATE SET description = EXCLUDED.description;

-- 2. Seed Departments
INSERT INTO departments (id, name, code, description, created_at) VALUES
('11111111-1111-1111-1111-111111111111', 'Ban Giám Đốc', 'BOD', 'Ban Giám Đốc điều hành', NOW()),
('22222222-2222-2222-2222-222222222222', 'Phòng Phát triển Phần mềm', 'DEV_DEPT', 'Phòng kỹ thuật phát triển sản phẩm', NOW()),
('33333333-3333-3333-3333-333333333333', 'Phòng Hành chính Nhân sự', 'HR_DEPT', 'Phòng nhân sự và hành chính', NOW()),
('44444444-4444-4444-4444-444444444444', 'Phòng Đảm bảo Chất lượng', 'QA_DEPT', 'Phòng kiểm thử QA & QC', NOW())
ON CONFLICT (code) DO UPDATE SET name = EXCLUDED.name, description = EXCLUDED.description;

-- 3. Seed Job Levels
INSERT INTO job_levels (id, name, code, description, created_at) VALUES
('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Director', 'DIR', 'Giám đốc bộ phận', NOW()),
('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'HR Manager', 'HRM', 'Quản lý nhân sự', NOW()),
('cccccccc-cccc-cccc-cccc-cccccccccccc', 'Technical Leader', 'TECH_LEAD', 'Trưởng nhóm kỹ thuật / PM', NOW()),
('dddddddd-dddd-dddd-dddd-dddddddddddd', 'Middle Developer', 'MID_DEV', 'Lập trình viên trung cấp', NOW()),
('eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee', 'Junior Developer', 'JUN_DEV', 'Lập trình viên sơ cấp', NOW()),
('ffffffff-ffff-ffff-ffff-ffffffffffff', 'Intern', 'INT', 'Thực tập sinh', NOW())
ON CONFLICT (code) DO UPDATE SET name = EXCLUDED.name, description = EXCLUDED.description;

-- 4. Seed default Users (Password for all accounts is '1234')
INSERT INTO users (id, email, password_hash, full_name, role_id, department_id, level_id, status, presence_status, join_date, require_password_change, created_at) VALUES
-- Admin User
('c1a8fb21-127e-4b4d-bb8e-0fde6b3a2a11', 'admin@erp.company.com', '$2a$10$eImiTXuWV5jih2Bt5MLu/.0L2G1Q1kyM729C0s/5.j97p2T9O7mKi', 'Nguyễn Minh Hoàng', '00000000-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'ACTIVE', 'OFFLINE', '2020-01-15', false, NOW()),
-- HR Manager
('c2a8fb21-127e-4b4d-bb8e-0fde6b3a2a12', 'tranthib@erp.company.com', '$2a$10$eImiTXuWV5jih2Bt5MLu/.0L2G1Q1kyM729C0s/5.j97p2T9O7mKi', 'Trần Thị Bích', '00000000-0000-0000-0000-000000000002', '33333333-3333-3333-3333-333333333333', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'ACTIVE', 'OFFLINE', '2021-03-20', false, NOW()),
-- PM User
('c3a8fb21-127e-4b4d-bb8e-0fde6b3a2a13', 'lehoangnam@erp.company.com', '$2a$10$eImiTXuWV5jih2Bt5MLu/.0L2G1Q1kyM729C0s/5.j97p2T9O7mKi', 'Lê Hoàng Nam', '00000000-0000-0000-0000-000000000003', '22222222-2222-2222-2222-222222222222', 'cccccccc-cccc-cccc-cccc-cccccccccccc', 'ACTIVE', 'OFFLINE', '2019-06-10', false, NOW()),
-- Developer User
('c4a8fb21-127e-4b4d-bb8e-0fde6b3a2a14', 'phamvanminh@erp.company.com', '$2a$10$eImiTXuWV5jih2Bt5MLu/.0L2G1Q1kyM729C0s/5.j97p2T9O7mKi', 'Phạm Văn Minh', '00000000-0000-0000-0000-000000000004', '22222222-2222-2222-2222-222222222222', 'dddddddd-dddd-dddd-dddd-dddddddddddd', 'ACTIVE', 'OFFLINE', '2023-02-01', false, NOW())
ON CONFLICT (email) DO NOTHING;

-- 5. Seed default Permissions Mapping to Roles
INSERT INTO role_permissions (role_id, permission_id)
SELECT '00000000-0000-0000-0000-000000000001', p.id FROM permissions p
ON CONFLICT DO NOTHING;
