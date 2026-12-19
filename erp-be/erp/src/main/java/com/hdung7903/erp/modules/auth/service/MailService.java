package com.hdung7903.erp.modules.auth.service;

import jakarta.mail.MessagingException;
import jakarta.mail.internet.MimeMessage;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.JavaMailSenderImpl;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import org.thymeleaf.TemplateEngine;
import org.thymeleaf.context.Context;
import com.hdung7903.erp.modules.setting.service.SystemConfigService;

import java.util.Properties;

@Service
@RequiredArgsConstructor
@Slf4j
public class MailService {

    private final JavaMailSender mailSender;
    private final TemplateEngine templateEngine;
    private final SystemConfigService systemConfigService;

    @Value("${spring.mail.username:noreply@hdung7903.id.vn}")
    private String fromEmail;

    @Value("${app.login-url:http://localhost:3000}")
    private String loginUrl;

    @Value("${app.company-name:hdung7903}")
    private String companyName;

    /**
     * Builds a mail sender from the runtime `smtp_*` system settings when configured;
     * otherwise falls back to the Spring-configured default sender (application.properties).
     */
    @Value("${app.demo.lockdown:false}")
    private boolean demoLockdown;

    private JavaMailSender resolveMailSender() {
        String host = systemConfigService.getConfigValue("smtp_host");
        if (host == null || host.isBlank()) {
            return mailSender;
        }
        JavaMailSenderImpl impl = new JavaMailSenderImpl();
        impl.setHost(host.trim());

        String port = systemConfigService.getConfigValue("smtp_port");
        if (port != null && !port.isBlank()) {
            try { impl.setPort(Integer.parseInt(port.trim())); } catch (NumberFormatException ignored) {}
        }
        String user = systemConfigService.getConfigValue("smtp_user");
        String pass = systemConfigService.getConfigValue("smtp_pass");
        if (user != null) impl.setUsername(user.trim());
        if (pass != null) impl.setPassword(pass);

        Properties props = impl.getJavaMailProperties();
        props.put("mail.transport.protocol", "smtp");
        props.put("mail.smtp.auth", "true");
        String secure = systemConfigService.getConfigValue("smtp_secure");
        if ("SSL_TLS".equalsIgnoreCase(secure)) {
            props.put("mail.smtp.ssl.enable", "true");
        } else if ("NONE".equalsIgnoreCase(secure)) {
            props.put("mail.smtp.auth", "false");
        } else {
            props.put("mail.smtp.starttls.enable", "true");
        }
        return impl;
    }

    private String resolveFromAddress() {
        String user = systemConfigService.getConfigValue("smtp_user");
        return (user != null && !user.isBlank()) ? user.trim() : fromEmail;
    }

    // ─── OTP Email ────────────────────────────────────────────────────────────

    @Async
    public void sendOtpEmail(String to, String userName, String otp, int validMinutes) {
        if (demoLockdown) {
            return;
        }
        try {
            Context context = new Context();
            context.setVariable("userName", userName);
            context.setVariable("otpCode", otp);
            context.setVariable("validMinutes", validMinutes);

            String htmlContent = templateEngine.process("otp-email", context);

            JavaMailSender sender = resolveMailSender();
            MimeMessage message = sender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, true, "UTF-8");
            helper.setFrom(resolveFromAddress());
            helper.setTo(to);
            helper.setSubject("Mã xác nhận (OTP) đặt lại mật khẩu");
            helper.setText(htmlContent, true);

            sender.send(message);
            log.info("OTP email sent to {}", to);
        } catch (Exception e) {
            log.error("Failed to send OTP email to {}: {}", to, e.getMessage());
            throw new RuntimeException("Lỗi gửi email xác nhận. Vui lòng cấu hình SMTP đúng.");
        }
    }

    // ─── Welcome / Onboarding Email ───────────────────────────────────────────

    /**
     * Gửi email chào mừng nhân viên mới với thông tin đăng nhập tạm thời.
     * Chạy bất đồng bộ (@Async) để không block request của admin.
     *
     * @param to                Email nhân viên
     * @param fullName          Họ và tên nhân viên
     * @param department        Tên phòng ban
     * @param roleLevel         Chức vụ · Cấp bậc (ví dụ: "Developer · Junior")
     * @param joinDate          Ngày bắt đầu (dạng String đã format)
     * @param temporaryPassword Mật khẩu tạm thời sinh ngẫu nhiên
     */
    @Async
    public void sendWelcomeEmail(String to, String fullName, String department,
                                  String roleLevel, String joinDate, String temporaryPassword) {
        if (demoLockdown) {
            return;
        }
        try {
            Context context = new Context();
            context.setVariable("fullName", fullName);
            context.setVariable("email", to);
            context.setVariable("department", department);
            context.setVariable("roleLevel", roleLevel);
            context.setVariable("joinDate", joinDate);
            context.setVariable("temporaryPassword", temporaryPassword);
            context.setVariable("loginUrl", loginUrl);
            context.setVariable("companyName", companyName);

            String htmlContent = templateEngine.process("welcome-employee", context);

            JavaMailSender sender = resolveMailSender();
            MimeMessage message = sender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, true, "UTF-8");
            helper.setFrom(resolveFromAddress());
            helper.setTo(to);
            helper.setSubject("[ERP] Chào mừng " + fullName + " — Thông tin đăng nhập tài khoản");
            helper.setText(htmlContent, true);

            sender.send(message);
            log.info("Welcome email sent to new employee: {}", to);
        } catch (Exception e) {
            // Log lỗi nhưng không throw để không fail toàn bộ onboarding nếu SMTP chưa config
            log.error("Failed to send welcome email to {}: {}", to, e.getMessage());
        }
    }
}

