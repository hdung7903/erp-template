package com.example.erp.modules.auth.service;

import jakarta.mail.MessagingException;
import jakarta.mail.internet.MimeMessage;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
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
            log.info("OTP email sent successfully to {}", to);
        } catch (MessagingException e) {
            log.error("Failed to send OTP email to {}: {}", to, e.getMessage());
            throw new RuntimeException("Lỗi gửi email xác nhận. Vui lòng cấu hình SMTP đúng.");
        }
    }
}
