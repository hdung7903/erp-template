package com.hdung7903.erp.modules.ticket.dto;

import lombok.*;
import java.time.LocalDateTime;
import java.util.UUID;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class TicketCommentDto {
    private UUID id;
    private String senderName;
    private String senderEmail;
    private String content;
    private LocalDateTime createdAt;
}
