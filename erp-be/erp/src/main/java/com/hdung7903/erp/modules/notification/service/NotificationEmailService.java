package com.hdung7903.erp.modules.notification.service;

import jakarta.mail.internet.MimeMessage;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import org.springframework.web.util.HtmlUtils;

/**
 * Optional email copy of an in-app notification. Contains only what the in-app
 * notification already contains. Failures are logged and never propagated.
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class NotificationEmailService {

    private final JavaMailSender mailSender;

    @Value("${app.mail.enabled:false}")
    private boolean enabled;

    @Value("${spring.mail.username:noreply@hdung7903.id.vn}")
    private String fromEmail;

    @Value("${app.login-url:http://localhost:3000}")
    private String appUrl;

    @Value("${app.demo.lockdown:false}")
    private boolean demoLockdown;

    public boolean isEnabled() {
        return enabled && !demoLockdown;
    }

    @Async
    public void sendNotificationEmail(String to, String fullName, String title, String content) {
        if (!enabled || demoLockdown || to == null || to.isBlank()) {
            return;
        }
        try {
            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, true, "UTF-8");
            if (fromEmail != null && !fromEmail.isBlank()) {
                helper.setFrom(fromEmail);
            }
            helper.setTo(to);
            helper.setSubject(sanitizeSubject(title));
            helper.setText(buildHtml(fullName, title, content), true);
            mailSender.send(message);
            log.info("Notification email sent");
        } catch (Exception e) {
            log.warn("Failed to send notification email: {}", e.getMessage());
        }
    }

    String buildHtml(String fullName, String title, String content) {
        return "<div style=\"font-family:Arial,sans-serif;max-width:600px;margin:0 auto\">"
                + "<h3>" + HtmlUtils.htmlEscape(nullToEmpty(title)) + "</h3>"
                + "<p>Xin chào " + HtmlUtils.htmlEscape(nullToEmpty(fullName)) + ",</p>"
                + "<p>" + HtmlUtils.htmlEscape(nullToEmpty(content)) + "</p>"
                + "<p><a href=\"" + HtmlUtils.htmlEscape(appUrl + "/notifications") + "\">Mở trung tâm thông báo</a></p>"
                + "<p style=\"color:#6b7280;font-size:12px\">Bạn nhận email này vì đã bật nhận thông báo qua email trong phần Cài đặt cá nhân.</p>"
                + "</div>";
    }

    private static String sanitizeSubject(String title) {
        String t = nullToEmpty(title).replaceAll("[\\r\\n]+", " ").trim();
        return "[ERP] " + t;
    }

    private static String nullToEmpty(String s) {
        return s == null ? "" : s;
    }
}
