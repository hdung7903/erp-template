-- Delete users with domain @erp.company.com
DELETE FROM user_skills WHERE user_id IN (SELECT id FROM users WHERE email LIKE '%@erp.company.com');
DELETE FROM leave_balances WHERE user_id IN (SELECT id FROM users WHERE email LIKE '%@erp.company.com');
DELETE FROM timekeeping WHERE user_id IN (SELECT id FROM users WHERE email LIKE '%@erp.company.com');
DELETE FROM leave_request_approvals WHERE leave_request_id IN (SELECT id FROM leave_requests WHERE user_id IN (SELECT id FROM users WHERE email LIKE '%@erp.company.com'));
DELETE FROM leave_requests WHERE user_id IN (SELECT id FROM users WHERE email LIKE '%@erp.company.com');
DELETE FROM contract_amendments WHERE contract_id IN (SELECT id FROM contracts WHERE user_id IN (SELECT id FROM users WHERE email LIKE '%@erp.company.com'));
DELETE FROM contracts WHERE user_id IN (SELECT id FROM users WHERE email LIKE '%@erp.company.com');
DELETE FROM project_members WHERE user_id IN (SELECT id FROM users WHERE email LIKE '%@erp.company.com');
DELETE FROM chat_channel_members WHERE user_id IN (SELECT id FROM users WHERE email LIKE '%@erp.company.com');
DELETE FROM chat_messages WHERE sender_id IN (SELECT id FROM users WHERE email LIKE '%@erp.company.com');
DELETE FROM direct_messages WHERE sender_id IN (SELECT id FROM users WHERE email LIKE '%@erp.company.com') OR recipient_id IN (SELECT id FROM users WHERE email LIKE '%@erp.company.com');
DELETE FROM users WHERE email LIKE '%@erp.company.com';
