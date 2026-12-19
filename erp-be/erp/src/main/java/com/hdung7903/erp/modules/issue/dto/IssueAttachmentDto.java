package com.hdung7903.erp.modules.issue.dto;

import lombok.*;
import java.time.LocalDateTime;
import java.util.UUID;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class IssueAttachmentDto {
    private UUID id;
    private UUID issueId;
    private String fileName;
    private String contentType;
    private long sizeBytes;
    private UUID uploaderId;
    private String uploaderName;
    private LocalDateTime createdAt;
}
