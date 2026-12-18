package com.hdung7903.erp.modules.ticket.dto;

import lombok.*;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class TicketDto {
    private UUID id;
    private String title;
    private String description;
    private String category;
    private String priority;
    private String status;
    private String creatorName;
    private String creatorEmail;
    private String assigneeName;
    private String assigneeEmail;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;

    // Account Request Details
    private String accountAction;
    private String targetFullName;
    private String targetEmail;
    private String targetRole;
    private String targetSystemRole;
    private String targetLevel;
    private UUID targetUserId;

    private UUID clientId;
    private UUID issueId;
    private String issueKey;

    private String fileUrl;
    private String fileName;

    private List<TicketCommentDto> comments;
    private List<TicketTimelineDto> timeline;
}
