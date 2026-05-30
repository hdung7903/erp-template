package com.example.erp.modules.auth.service;

import jakarta.mail.MessagingException;
import jakarta.mail.internet.MimeMessage;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import org.thymeleaf.TemplateEngine;
import org.thymeleaf.context.Context;

@Service
@RequiredArgsConstructor
@Slf4j
public class MailService {

    private final JavaMailSender mailSender;
    private final TemplateEngine templateEngine;

    @Value("${spring.mail.username:noreply@erp.com}")
    private String fromEmail;

    @Value("${app.login-url:http://localhost:3000}")
    private String loginUrl;

    @Value("${app.company-name:ERP Company}")
    private String companyName;

    // ─── OTP Email ────────────────────────────────────────────────────────────

    @Async
    public void sendOtpEmail(String to, String userName, String otp, int validMinutes) {
        try {
            Context context = new Context();
            context.setVariable("userName", userName);
            context.setVariable("otpCode", otp);
            context.setVariable("validMinutes", validMinutes);

            String htmlContent = templateEngine.process("otp-email", context);

            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, true, "UTF-8");
            helper.setFrom(fromEmail);
            helper.setTo(to);
            helper.setSubject("Mã xác nhận (OTP) đặt lại mật khẩu");
            helper.setText(htmlContent, true);

            mailSender.send(message);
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

            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, true, "UTF-8");
            helper.setFrom(fromEmail);
            helper.setTo(to);
            helper.setSubject("[ERP] Chào mừng " + fullName + " — Thông tin đăng nhập tài khoản");
            helper.setText(htmlContent, true);

            mailSender.send(message);
            log.info("Welcome email sent to new employee: {}", to);
        } catch (Exception e) {
            // Log lỗi nhưng không throw để không fail toàn bộ onboarding nếu SMTP chưa config
            log.error("Failed to send welcome email to {}: {}", to, e.getMessage());
        }
    }
}

