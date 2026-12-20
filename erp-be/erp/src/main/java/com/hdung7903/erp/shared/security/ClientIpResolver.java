package com.hdung7903.erp.shared.security;

import jakarta.servlet.http.HttpServletRequest;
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

    static final String XFF = "X-Forwarded-For";

    private final int trustedProxyHops;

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
        return request.getRemoteAddr();
    }
}
