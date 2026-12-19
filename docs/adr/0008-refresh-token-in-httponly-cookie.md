# ADR-0008: Refresh token in an HttpOnly cookie

- **Status:** accepted
- **Context:** the browser kept both JWTs in `localStorage`, so any XSS could steal a 7-day refresh token and mint new sessions indefinitely. The old refresh call also pointed at `/api/auth/...` and silently stopped working after the `/api/v1` rename.
- **Decision:**
  - `POST /api/v1/auth/login` and `/refresh-token` set `erp_refresh` as `HttpOnly; Secure; SameSite=Lax; Path=/api/v1/auth`. The JSON body no longer carries the refresh token.
  - `/refresh-token` reads the cookie (a body token is still accepted for non-browser clients); `/logout` revokes the token in Redis and clears the cookie.
  - The short-lived access token stays in `localStorage` because the WebSocket handshake and `Authorization: Bearer` calls need it from JavaScript. Moving it to memory-only was considered and deliberately skipped: it needs async session restore on every page load, and an XSS can read an in-memory token almost as easily. The mitigations are the short access-token TTL, the CSP, and the HttpOnly refresh cookie, which stops long-lived theft.
  - CSRF: the cookie is `SameSite=Lax` and only used by one JSON `POST` endpoint that returns tokens to the caller, so a cross-site page can neither trigger a refresh with side effects nor read the response (CORS allows only configured origins).
- **Consequences:** XSS can still use the access token while the page is open, but can no longer exfiltrate a long-lived credential. Refresh tokens are single-use per user in Redis, so a second login elsewhere invalidates the first device's cookie (pre-existing behaviour). Set `APP_AUTH_COOKIE_SECURE=false` only for plain-http local setups.
