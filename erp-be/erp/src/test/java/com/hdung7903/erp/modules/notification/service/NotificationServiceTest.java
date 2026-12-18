package com.hdung7903.erp.modules.notification.service;

import com.hdung7903.erp.modules.notification.dto.NotificationDto;
import com.hdung7903.erp.modules.notification.entity.Notification;
import com.hdung7903.erp.modules.notification.repository.NotificationRepository;
import com.hdung7903.erp.modules.user.entity.User;
import com.hdung7903.erp.modules.user.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
@Transactional
public class NotificationServiceTest {

    @Autowired
    private NotificationService notificationService;

    @Autowired
    private NotificationRepository notificationRepository;

    @Autowired
    private UserRepository userRepository;

    @Test
    public void testCreateAndGetNotifications() {
        User recipient = userRepository.findAll().stream().findFirst()
                .orElseThrow(() -> new IllegalStateException("No users found"));

        NotificationDto dto = notificationService.createNotification(
                recipient,
                "Thông báo test",
                "Nội dung thông báo kiểm thử hệ thống",
                "SYSTEM",
                UUID.randomUUID()
        );

        assertNotNull(dto.getId());
        assertEquals("Thông báo test", dto.getTitle());
        assertEquals("Nội dung thông báo kiểm thử hệ thống", dto.getContent());
        assertEquals("SYSTEM", dto.getNotificationType());
        assertFalse(dto.getIsRead());

        List<NotificationDto> notifications = notificationService.getNotifications(recipient.getId());
        assertFalse(notifications.isEmpty());
        assertTrue(notifications.stream().anyMatch(n -> n.getId().equals(dto.getId())));
    }

    @Test
    public void testMarkAsRead() {
        User recipient = userRepository.findAll().stream().findFirst()
                .orElseThrow(() -> new IllegalStateException("No users found"));

        NotificationDto dto = notificationService.createNotification(
                recipient,
                "Thông báo cần đọc",
                "Chi tiết nội dung",
                "KANBAN",
                null
        );

        assertFalse(dto.getIsRead());

        NotificationDto updated = notificationService.markAsRead(dto.getId(), recipient.getId());
        assertTrue(updated.getIsRead());

        Notification dbNotif = notificationRepository.findById(dto.getId()).orElseThrow();
        assertTrue(dbNotif.getIsRead());
    }

    @Test
    public void testMarkAllAsRead() {
        User recipient = userRepository.findAll().stream().findFirst()
                .orElseThrow(() -> new IllegalStateException("No users found"));

        notificationService.createNotification(recipient, "Notif 1", "Content 1", "TICKET", null);
        notificationService.createNotification(recipient, "Notif 2", "Content 2", "KANBAN", null);

        List<NotificationDto> before = notificationService.getNotifications(recipient.getId());
        assertTrue(before.stream().anyMatch(n -> !n.getIsRead()));

        notificationService.markAllAsRead(recipient.getId());

        List<NotificationDto> after = notificationService.getNotifications(recipient.getId());
        assertTrue(after.stream().allMatch(n -> n.getIsRead()));
    }
}
