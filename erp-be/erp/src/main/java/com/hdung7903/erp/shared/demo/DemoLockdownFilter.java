package com.hdung7903.erp.shared.demo;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;
import org.springframework.web.util.UrlPathHelper;

import java.io.IOException;
import java.util.List;
import java.util.Locale;
import java.util.regex.Pattern;

/**
 * Single choke point for path-based demo lockdown: answers 403 for sign-up / recovery / password
 * change / onboarding endpoints and for the realtime WebSocket handshake. No-op unless
 * app.demo.lockdown=true.
 */
@Component
public class DemoLockdownFilter extends OncePerRequestFilter {

    private static final String API = "/api/v1";

    private static final List<String> BLOCKED_AUTH = List.of(
            "/auth/register", "/auth/signup", "/auth/forgot-password", "/auth/verify-otp",
            "/auth/reset-password", "/auth/change-password", "/auth/first-time-change",
            "/auth/change-email");
    private static final String TICKET_UPLOAD = API + "/tickets/upload";
    private static final Pattern ISSUE_ATTACHMENT_UPLOAD = Pattern.compile("^" + API + "/issues/[^/]+/attachments$");
    private static final Pattern WEBSOCKET = Pattern.compile("^" + API + "/ws(/.*)?$");

    @Value("${app.demo.lockdown:false}")
    private boolean lockdown;

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        if (lockdown && isBlocked(request)) {
            response.setStatus(HttpServletResponse.SC_FORBIDDEN);
            response.setContentType("application/json");
            response.setCharacterEncoding("UTF-8");
            String message = DemoLockdown.MESSAGE.replace("\"", "'");
            response.getWriter().write("{\"status\":403,\"error\":\"Forbidden\",\"code\":\"DEMO_LOCKDOWN\","
                    + "\"message\":\"" + message + "\"}");
            return;
        }
        chain.doFilter(request, response);
    }

    private static boolean isBlocked(HttpServletRequest request) {
        // Same decoding Spring MVC applies before routing: percent-decoding, ;params stripped, // collapsed.
        String path = UrlPathHelper.defaultInstance.getPathWithinApplication(request);
        path = path.toLowerCase(Locale.ROOT);
        while (path.contains("//")) {
            path = path.replace("//", "/");
        }
        if (path.length() > 1 && path.endsWith("/")) {
            path = path.substring(0, path.length() - 1);
        }
        if (WEBSOCKET.matcher(path).matches()) {
            return true;
        }
        String method = request.getMethod();
        if (!"POST".equals(method) && !"PUT".equals(method) && !"PATCH".equals(method)) {
            return false;
        }
        if (path.equals(TICKET_UPLOAD) || ("POST".equals(method) && ISSUE_ATTACHMENT_UPLOAD.matcher(path).matches())) {
            return true;
        }
        if (path.equals(API + "/hrm/employees")) {
            return "POST".equals(method);
        }
        for (String blocked : BLOCKED_AUTH) {
            if (path.equals(API + blocked)) {
                return true;
            }
        }
        return false;
    }
}
