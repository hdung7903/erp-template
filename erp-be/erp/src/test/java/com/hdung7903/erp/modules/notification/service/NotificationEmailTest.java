package com.hdung7903.erp.modules.notification.service;

import com.hdung7903.erp.modules.notification.entity.Notification;
import com.hdung7903.erp.modules.notification.repository.NotificationRepository;
import com.hdung7903.erp.modules.user.entity.User;
import com.hdung7903.erp.modules.user.repository.UserRepository;
import com.hdung7903.erp.shared.websocket.ChatWebSocketHandler;
import jakarta.mail.internet.MimeMessage;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.mail.MailSendException;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.JavaMailSenderImpl;
import org.springframework.test.util.ReflectionTestUtils;

import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class NotificationEmailTest {

    private NotificationEmailService emailService(JavaMailSender sender, boolean enabled) {
        NotificationEmailService s = new NotificationEmailService(sender);
        ReflectionTestUtils.setField(s, "enabled", enabled);
        ReflectionTestUtils.setField(s, "fromEmail", "noreply@example.com");
        ReflectionTestUtils.setField(s, "appUrl", "http://localhost:3000");
        return s;
    }

    private JavaMailSender mockSender() {
        JavaMailSender sender = mock(JavaMailSender.class);
        when(sender.createMimeMessage()).thenReturn(new JavaMailSenderImpl().createMimeMessage());
        return sender;
    }

    @Test
    void sendsEscapedHtmlWhenEnabled() throws Exception {
        JavaMailSender sender = mockSender();
        NotificationEmailService s = emailService(sender, true);

        s.sendNotificationEmail("a@x.com", "<b>An</b>", "Giao <script>", "Nội dung <img src=x onerror=1>\nline");

        ArgumentCaptor<MimeMessage> cap = ArgumentCaptor.forClass(MimeMessage.class);
        verify(sender).send(cap.capture());
        MimeMessage msg = cap.getValue();
        msg.saveChanges();
        assertEquals("[ERP] Giao <script>", msg.getSubject());
        String html = s.buildHtml("<b>An</b>", "Giao <script>", "Nội dung <img src=x onerror=1>");
        assertFalse(html.contains("<script>"));
        assertFalse(html.contains("<img"));
        assertTrue(html.contains("&lt;script&gt;"));
    }

    @Test
    void doesNothingWhenDisabled() {
        JavaMailSender sender = mockSender();
        emailService(sender, false).sendNotificationEmail("a@x.com", "n", "t", "c");
        verifyNoInteractions(sender);
    }

    @Test
    void sendFailureIsSwallowed() {
        JavaMailSender sender = mockSender();
        doThrow(new MailSendException("smtp down")).when(sender).send(any(MimeMessage.class));
        assertDoesNotThrow(() -> emailService(sender, true).sendNotificationEmail("a@x.com", "n", "t", "c"));
    }

    private NotificationService notificationService(NotificationEmailService email) {
        NotificationRepository repo = mock(NotificationRepository.class);
        when(repo.save(any(Notification.class))).thenAnswer(i -> {
            Notification n = i.getArgument(0);
            n.setId(UUID.randomUUID());
            return n;
        });
        return new NotificationService(repo, mock(ChatWebSocketHandler.class), email, mock(UserRepository.class));
    }

    private User user(boolean optIn) {
        return User.builder().id(UUID.randomUUID()).email("u@x.com").fullName("U")
                .notificationEmailEnabled(optIn).build();
    }

    @Test
    void createNotificationEmailsOptedInUser() {
        NotificationEmailService email = mock(NotificationEmailService.class);
        when(email.isEnabled()).thenReturn(true);
        notificationService(email).createNotification(user(true), "T", "C", "issue", null);
        verify(email).sendNotificationEmail("u@x.com", "U", "T", "C");
    }

    @Test
    void createNotificationSkipsEmailWhenNotOptedInOrDisabled() {
        NotificationEmailService email = mock(NotificationEmailService.class);
        when(email.isEnabled()).thenReturn(true);
        notificationService(email).createNotification(user(false), "T", "C", "issue", null);
        when(email.isEnabled()).thenReturn(false);
        notificationService(email).createNotification(user(true), "T", "C", "issue", null);
        verify(email, never()).sendNotificationEmail(any(), any(), any(), any());
    }

    @Test
    void emailFailureNeverBreaksNotification() {
        NotificationEmailService email = mock(NotificationEmailService.class);
        when(email.isEnabled()).thenReturn(true);
        doThrow(new RuntimeException("boom")).when(email).sendNotificationEmail(any(), any(), any(), any());
        assertDoesNotThrow(() -> notificationService(email).createNotification(user(true), "T", "C", "issue", null));
    }
}
