package com.hdung7903.erp.shared.security;

import jakarta.servlet.http.HttpServletRequest;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

/**
 * Single source of truth for "who is the client". X-Forwarded-For is only trusted as far as
 * {@code app.rate-limit.trusted-proxy-hops} says: each trusted proxy appends the address it saw, so the
 * client is the Nth entry from the right. Anything further left is client-controlled and ignored.
 * <ul>
 *   <li>0: ignore the header, use the socket address (backend reachable directly).</li>
 *   <li>N: take the Nth entry from the right; fall back to the socket address if the header is
 *       missing, blank, has fewer than N entries, or the selected entry is empty.</li>
 * </ul>
 */
@Component
public class ClientIpResolver {

    private static final Logger log = LoggerFactory.getLogger(ClientIpResolver.class);
    static final String XFF = "X-Forwarded-For";

    private final int trustedProxyHops;
    private final java.util.concurrent.atomic.AtomicBoolean warnedIgnoredXff = new java.util.concurrent.atomic.AtomicBoolean();

    public ClientIpResolver(@Value("${app.rate-limit.trusted-proxy-hops:0}") int trustedProxyHops) {
        this.trustedProxyHops = Math.max(0, trustedProxyHops);
    }

    public String resolve(HttpServletRequest request) {
        if (trustedProxyHops > 0) {
            String xff = request.getHeader(XFF);
            if (xff != null && !xff.isBlank()) {
                String[] parts = xff.split(",", -1);
                if (parts.length >= trustedProxyHops) {
                    String candidate = parts[parts.length - trustedProxyHops].trim();
                    if (!candidate.isEmpty() && candidate.length() <= 45) return candidate;
                }
            }
        }
        else if (request.getHeader(XFF) != null && warnedIgnoredXff.compareAndSet(false, true)) {
            log.warn("X-Forwarded-For header received but app.rate-limit.trusted-proxy-hops=0, so it is ignored and the "
                    + "socket address is used for rate limiting. If the backend sits behind a reverse proxy, set "
                    + "APP_RATE_LIMIT_TRUSTED_PROXY_HOPS to the number of trusted proxies (this warning is logged once).");
        }
        return request.getRemoteAddr();
    }
}
