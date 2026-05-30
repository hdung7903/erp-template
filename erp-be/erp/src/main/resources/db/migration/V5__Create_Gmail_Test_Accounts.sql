-- Seed test accounts with Gmail addresses and password '123456789'
INSERT INTO users (id, email, password_hash, full_name, role_id, department_id, level_id, status, presence_status, join_date, require_password_change, created_at) VALUES
-- Admin Gmail User
('d1a8fb21-127e-4b4d-bb8e-0fde6b3a2a21', 'admin@gmail.com', '$2b$12$BhKdjCbEfo31hDzeCK1TFeHCnyGzQYc1HPR4pTiYqAj7jU1Y/QJ.y', 'Nguyễn Giám Đốc (Gmail)', '00000000-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'ACTIVE', 'OFFLINE', '2020-01-15', false, NOW()),
-- HR Manager Gmail User
('d2a8fb21-127e-4b4d-bb8e-0fde6b3a2a22', 'hr@gmail.com', '$2b$12$BhKdjCbEfo31hDzeCK1TFeHCnyGzQYc1HPR4pTiYqAj7jU1Y/QJ.y', 'Lê Nhân Sự (Gmail)', '00000000-0000-0000-0000-000000000002', '33333333-3333-3333-3333-333333333333', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'ACTIVE', 'OFFLINE', '2021-03-20', false, NOW()),
-- PM Gmail User
('d3a8fb21-127e-4b4d-bb8e-0fde6b3a2a23', 'pm@gmail.com', '$2b$12$BhKdjCbEfo31hDzeCK1TFeHCnyGzQYc1HPR4pTiYqAj7jU1Y/QJ.y', 'Phạm Quản Trị (Gmail)', '00000000-0000-0000-0000-000000000003', '22222222-2222-2222-2222-222222222222', 'cccccccc-cccc-cccc-cccc-cccccccccccc', 'ACTIVE', 'OFFLINE', '2019-06-10', false, NOW()),
-- Developer Gmail User
('d4a8fb21-127e-4b4d-bb8e-0fde6b3a2a24', 'dev@gmail.com', '$2b$12$BhKdjCbEfo31hDzeCK1TFeHCnyGzQYc1HPR4pTiYqAj7jU1Y/QJ.y', 'Nguyễn Lập Trình (Gmail)', '00000000-0000-0000-0000-000000000004', '22222222-2222-2222-2222-222222222222', 'dddddddd-dddd-dddd-dddd-dddddddddddd', 'ACTIVE', 'OFFLINE', '2023-02-01', false, NOW())
ON CONFLICT (email) DO NOTHING;
