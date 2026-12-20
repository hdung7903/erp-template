-- Security: V5 seeded admin/hr/pm/dev accounts with a publicly documented password
-- ('123456789'). Disable every one that still carries that exact seeded hash so a fresh
-- or existing deployment without demo mode has no guessable login.
--  * Rows are kept (not deleted) so foreign keys / audit history stay intact.
--  * Accounts whose password was changed (different hash) are left untouched.
--  * Demo mode (app.demo.enabled=true) re-activates them via DemoDataSeeder.
UPDATE users
SET status = 'INACTIVE',
    password_hash = '!DISABLED',
    require_password_change = true
WHERE id IN ('d1a8fb21-127e-4b4d-bb8e-0fde6b3a2a21',
             'd2a8fb21-127e-4b4d-bb8e-0fde6b3a2a22',
             'd3a8fb21-127e-4b4d-bb8e-0fde6b3a2a23',
             'd4a8fb21-127e-4b4d-bb8e-0fde6b3a2a24')
  AND password_hash = '$2b$12$BhKdjCbEfo31hDzeCK1TFeHCnyGzQYc1HPR4pTiYqAj7jU1Y/QJ.y';
