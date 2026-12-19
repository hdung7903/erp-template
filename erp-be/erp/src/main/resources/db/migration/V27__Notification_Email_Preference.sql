-- Per-user opt-in for receiving in-app notifications by email (default off).
ALTER TABLE users ADD COLUMN notification_email_enabled BOOLEAN NOT NULL DEFAULT FALSE;
