package com.hdung7903.erp.shared.security;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;
import org.springframework.web.util.UrlPathHelper;

import java.io.IOException;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Sliding-window rate limit for the unauthenticated auth endpoints, keyed by client IP.
 * In-memory (per instance), which is enough to blunt password / OTP guessing on a single-node deploy.
 */
@Component
public class AuthRateLimitFilter extends OncePerRequestFilter {

    static final Set<String> LIMITED_PATHS = Set.of(
            "/api/v1/auth/login", "/api/v1/auth/forgot-password",
            "/api/v1/auth/verify-otp", "/api/v1/auth/reset-password",
            "/api/v1/auth/refresh-token");

    /** Decoded, normalized path (same view the servlet mapping uses), so {@code /auth/logi%6e} cannot dodge the limit. */
    private static String path(HttpServletRequest request) {
        return UrlPathHelper.defaultInstance.getPathWithinApplication(request);
    }

    private final int maxRequests;
    private final long windowMillis;
    private final ClientIpResolver clientIpResolver;
    private final Map<String, Deque<Long>> hits = new ConcurrentHashMap<>();

    public AuthRateLimitFilter(@Value("${app.rate-limit.auth.max-requests:10}") int maxRequests,
                               @Value("${app.rate-limit.auth.window-seconds:60}") long windowSeconds,
                               ClientIpResolver clientIpResolver) {
        this.clientIpResolver = clientIpResolver;
        this.maxRequests = maxRequests;
        this.windowMillis = windowSeconds * 1000;
    }

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        return !"POST".equals(request.getMethod()) || !LIMITED_PATHS.contains(path(request));
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        long now = System.currentTimeMillis();
        long retryAfterMs = tryAcquire(path(request) + '|' + clientIpResolver.resolve(request), now);
        if (retryAfterMs > 0) {
            response.setStatus(429);
            response.setHeader("Retry-After", String.valueOf((retryAfterMs + 999) / 1000));
            response.setContentType("application/json");
            response.setCharacterEncoding("UTF-8");
            response.getWriter().write("{\"error\":\"Too Many Requests\",\"message\":\"Bạn thao tác quá nhanh. Vui lòng thử lại sau ít phút.\"}");
            return;
        }
        chain.doFilter(request, response);
    }

    /** Returns 0 if allowed, otherwise the milliseconds until a slot frees up. */
    long tryAcquire(String key, long now) {
        Deque<Long> window = hits.computeIfAbsent(key, k -> new ArrayDeque<>());
        synchronized (window) {
            while (!window.isEmpty() && now - window.peekFirst() >= windowMillis) window.pollFirst();
            if (window.size() >= maxRequests) return windowMillis - (now - window.peekFirst());
            window.addLast(now);
        }
        if (hits.size() > 10_000) {
            hits.entrySet().removeIf(e -> {
                synchronized (e.getValue()) {
                    return e.getValue().isEmpty() || now - e.getValue().peekLast() >= windowMillis;
                }
            });
        }
        return 0;
    }
}
