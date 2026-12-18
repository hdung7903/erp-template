package com.hdung7903.erp.modules.notification.dto;

import lombok.*;
import java.time.LocalDateTime;
import java.util.UUID;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class NotificationDto {
    private UUID id;
    private UUID userId;
    private String title;
    private String content;
    private String notificationType;
    private Boolean isRead;
    private UUID referenceId;
    private LocalDateTime createdAt;
}
