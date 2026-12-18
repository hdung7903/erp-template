-- Rebrand demo accounts from public @gmail.com addresses (owned by third parties,
-- so OTP / welcome emails could reach strangers) to the hdung7903 company domain.
UPDATE users SET email = 'admin@hdung7903.com', full_name = 'Nguyễn Giám Đốc'
WHERE email = 'admin@gmail.com';

UPDATE users SET email = 'hr@hdung7903.com', full_name = 'Lê Nhân Sự'
WHERE email = 'hr@gmail.com';

UPDATE users SET email = 'pm@hdung7903.com', full_name = 'Phạm Quản Trị'
WHERE email = 'pm@gmail.com';

UPDATE users SET email = 'dev@hdung7903.com', full_name = 'Nguyễn Lập Trình'
WHERE email = 'dev@gmail.com';

-- Company display name used by the Settings screen
INSERT INTO system_configs (config_key, config_value, description)
SELECT 'company_name', 'hdung7903', 'Tên công ty hiển thị'
WHERE NOT EXISTS (SELECT 1 FROM system_configs WHERE config_key = 'company_name');
