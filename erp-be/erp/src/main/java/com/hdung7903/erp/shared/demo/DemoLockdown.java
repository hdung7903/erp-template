package com.hdung7903.erp.shared.demo;

import java.util.List;
import java.util.Locale;

/**
 * Demo-lockdown mode (app.demo.lockdown / APP_DEMO_LOCKDOWN). When on, the deployed portfolio demo
 * accepts logins only from the seeded demo accounts and refuses every account-creation, recovery and
 * outbound-email path. Path-level blocking lives in {@link DemoLockdownFilter}; the few checks that
 * need request content or service state use this class.
 */
public final class DemoLockdown {

    public static final String MESSAGE =
            "Đây là hệ thống demo (chế độ khóa): tính năng này đã bị vô hiệu hóa. / "
                    + "This is a demo system in lockdown mode: this feature is disabled.";

    /** Accounts the DemoResetJob restores plus the staff the DemoDataSeeder creates. */
    public static final List<String> DEMO_LOGIN_EMAILS = List.of(
            "admin@hdung7903.id.vn", "hr@hdung7903.id.vn", "pm@hdung7903.id.vn", "dev@hdung7903.id.vn",
            "linh.tran@hdung7903.id.vn", "nam.le@hdung7903.id.vn", "an.pham@hdung7903.id.vn",
            "huy.vo@hdung7903.id.vn");

    private DemoLockdown() {
    }

    public static boolean isDemoAccount(String email) {
        return email != null && DEMO_LOGIN_EMAILS.contains(email.trim().toLowerCase(Locale.ROOT));
    }

    /** Thrown by service-level guards; mapped to HTTP 403 by the global exception handler. */
    public static class LockedException extends RuntimeException {
        public LockedException() {
            super(MESSAGE);
        }
    }
}
