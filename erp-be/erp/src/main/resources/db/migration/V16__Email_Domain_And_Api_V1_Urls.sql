-- Corporate email domain: hdung7903.com -> hdung7903.id.vn
UPDATE users
SET email = regexp_replace(email, '@hdung7903\.com$', '@hdung7903.id.vn')
WHERE email LIKE '%@hdung7903.com';

UPDATE users
SET personal_email = regexp_replace(personal_email, '@hdung7903\.com$', '@hdung7903.id.vn')
WHERE personal_email LIKE '%@hdung7903.com';

-- Attachment URLs are now served under /api/v1
UPDATE tickets SET file_url = replace(file_url, '/api/tickets/', '/api/v1/tickets/')
WHERE file_url LIKE '/api/tickets/%';
UPDATE chat_messages SET file_url = replace(file_url, '/api/tickets/', '/api/v1/tickets/')
WHERE file_url LIKE '/api/tickets/%';
UPDATE direct_messages SET file_url = replace(file_url, '/api/tickets/', '/api/v1/tickets/')
WHERE file_url LIKE '/api/tickets/%';
