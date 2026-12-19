# ADR-0009: Demo lockdown mode

## Status
Accepted

## Context
The deployed site is a portfolio demo. Visitors must be able to explore it with the seeded demo accounts, but real people must not be able to register, recover passwords, onboard accounts, receive email or chat with each other, and nobody should be able to lock the shared demo accounts out.

## Decision
A single property `app.demo.lockdown` (env `APP_DEMO_LOCKDOWN`, default `false` in code, `true` in `docker-compose.yml`) switches the backend into lockdown:

- `DemoLockdownFilter` (in the Spring Security chain) answers 403 with a clear message for forgot-password, verify-otp, reset-password, change-password, first-time-change, register/sign-up/change-email, `POST /hrm/employees`, and the whole `/api/v1/ws/**` handshake (chat and presence). REST endpoints stay available; the frontend refreshes through REST.
- `AuthService.authenticateUser` accepts only the emails in `DemoLockdown.DEMO_LOGIN_EMAILS` (the accounts `DemoResetJob` restores and `DemoDataSeeder` creates). Any other email gets the same generic invalid-credentials error as a wrong password.
- `EmployeeService.onboardEmployee` and `TicketService.createTicket` for `ACCOUNT_REQUEST` throw `DemoLockdown.LockedException` (403), so tickets cannot auto-provision or lock accounts.
- `MailService` and `NotificationEmailService` become no-ops.
- `DemoLockdownInfoContributor` publishes boolean `app.demoLockdown` in the public actuator `/info`.

No existing code is removed; with the flag off behavior is unchanged.

## Consequences
- Checks are centralised in `shared/demo` (filter, constants, exception); only three service guards live elsewhere because they depend on request content.
- Password change is blocked on purpose so visitors cannot lock others out of shared demo accounts; the nightly `DemoResetJob` still restores them.
- The demo email allowlist must be updated if the seeder gains new accounts.
