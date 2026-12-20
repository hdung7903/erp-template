-- Security follow-up to V29. V29 only matched the one bcrypt hash written by V5, so any database that
-- ever ran in demo mode (DemoResetJob re-encodes the demo password with a fresh salt every night) kept
-- guessable logins. Disable the original seeded accounts by their fixed id / email instead of by hash.
--  * Rows are kept (not deleted) so foreign keys / audit history stay intact.
--  * A real password change cannot be distinguished from a demo re-encode (same flags, salted hash),
--    so these accounts are disabled unconditionally. Use APP_BOOTSTRAP_ADMIN_EMAIL/PASSWORD to create
--    the first real admin (see docs/ops/coolify.md).
--  * Demo mode (app.demo.enabled=true) re-activates them via DemoDataSeeder.
UPDATE users
SET status = 'INACTIVE',
    password_hash = '!DISABLED',
    require_password_change = true
WHERE (id IN ('d1a8fb21-127e-4b4d-bb8e-0fde6b3a2a21',
              'd2a8fb21-127e-4b4d-bb8e-0fde6b3a2a22',
              'd3a8fb21-127e-4b4d-bb8e-0fde6b3a2a23',
              'd4a8fb21-127e-4b4d-bb8e-0fde6b3a2a24')
       OR email IN ('admin@hdung7903.id.vn', 'hr@hdung7903.id.vn',
                    'pm@hdung7903.id.vn', 'dev@hdung7903.id.vn'))
  AND password_hash <> '!DISABLED';
