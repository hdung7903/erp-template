package com.hdung7903.erp.modules.issue.dto;

import lombok.*;
import java.time.LocalDateTime;
import java.util.UUID;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class IssueCommentDto {
    private UUID id;
    private String senderName;
    private String senderEmail;
    private String senderAvatar;
    private String content;
    private LocalDateTime createdAt;
    @Builder.Default
    private java.util.List<IssueMentionDto> mentions = new java.util.ArrayList<>();
}
