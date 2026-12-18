package com.hdung7903.erp.modules.notification.service;

import com.hdung7903.erp.modules.notification.dto.NotificationDto;
import com.hdung7903.erp.modules.notification.entity.Notification;
import com.hdung7903.erp.modules.notification.repository.NotificationRepository;
import com.hdung7903.erp.modules.user.entity.User;
import com.hdung7903.erp.shared.websocket.ChatWebSocketHandler;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class NotificationService {

    private final NotificationRepository notificationRepository;
    private final ChatWebSocketHandler chatWebSocketHandler;
    private final ObjectMapper objectMapper = new ObjectMapper();

    @Transactional
    public NotificationDto createNotification(User recipient, String title, String content, String type, UUID refId) {
        Notification notification = Notification.builder()
                .user(recipient)
                .title(title.trim())
                .content(content.trim())
                .notificationType(type.toUpperCase())
                .referenceId(refId)
                .isRead(false)
                .createdAt(LocalDateTime.now())
                .build();

        Notification saved = notificationRepository.save(notification);
        NotificationDto dto = mapToDto(saved);

        try {
            Map<String, Object> payload = new HashMap<>();
            payload.put("type", "NOTIFICATION");
            payload.put("id", dto.getId().toString());
            payload.put("title", dto.getTitle());
            payload.put("content", dto.getContent());
            payload.put("notificationType", dto.getNotificationType());
            payload.put("referenceId", dto.getReferenceId() != null ? dto.getReferenceId().toString() : null);
            payload.put("createdAt", dto.getCreatedAt().toString());

            String json = objectMapper.writeValueAsString(payload);
            chatWebSocketHandler.sendToUser(recipient.getId(), json);
        } catch (Exception e) {
            log.error("Failed to push real-time notification to user {}", recipient.getId(), e);
        }

        return dto;
    }

    @Transactional(readOnly = true)
    public List<NotificationDto> getNotifications(UUID userId) {
        List<Notification> list = notificationRepository.findByUserIdOrderByCreatedAtDesc(userId);
        return list.stream()
                .map(this::mapToDto)
                .collect(Collectors.toList());
    }

    @Transactional
    public NotificationDto markAsRead(UUID id, UUID userId) {
        Notification notification = notificationRepository.findById(id)
                .orElseThrow(() -> new NoSuchElementException("Thông báo không tồn tại."));

        if (!notification.getUser().getId().equals(userId)) {
            throw new IllegalArgumentException("Bạn không có quyền chỉnh sửa thông báo này.");
        }

        notification.setIsRead(true);
        return mapToDto(notificationRepository.save(notification));
    }

    @Transactional
    public void markAllAsRead(UUID userId) {
        List<Notification> list = notificationRepository.findByUserIdOrderByCreatedAtDesc(userId);
        for (Notification notif : list) {
            if (!notif.getIsRead()) {
                notif.setIsRead(true);
                notificationRepository.save(notif);
            }
        }
    }

    private NotificationDto mapToDto(Notification notif) {
        return NotificationDto.builder()
                .id(notif.getId())
                .userId(notif.getUser().getId())
                .title(notif.getTitle())
                .content(notif.getContent())
                .notificationType(notif.getNotificationType())
                .isRead(notif.getIsRead())
                .referenceId(notif.getReferenceId())
                .createdAt(notif.getCreatedAt())
                .build();
    }
}
