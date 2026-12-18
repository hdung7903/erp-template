package com.hdung7903.erp.modules.chat.dto;

import lombok.*;
import java.time.LocalDateTime;
import java.util.UUID;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ChatMessageDto {
    private UUID id;
    private UUID channelId;
    private String content;
    private String messageType;
    private String fileUrl;
    private UUID senderId;
    private String senderName;
    private String senderAvatar;
    private LocalDateTime createdAt;
}
