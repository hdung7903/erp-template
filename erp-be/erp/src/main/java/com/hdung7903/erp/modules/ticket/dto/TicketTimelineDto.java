package com.hdung7903.erp.modules.ticket.dto;

import lombok.*;
import java.time.LocalDateTime;
import java.util.UUID;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class TicketTimelineDto {
    private UUID id;
    private String title;
    private String description;
    private String status;
    private LocalDateTime createdAt;
}
