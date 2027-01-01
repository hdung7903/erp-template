package com.hdung7903.erp.modules.issue.dto;

import lombok.*;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class IssueDto {
    private UUID id;
    private UUID projectId;
    private String projectKey;
    private UUID sprintId;
    private String sprintName;
    private String issueKey; // e.g. ERP-101
    private String title;
    private String description;
    private String issueType; // EPIC, STORY, TASK, BUG
    private String priority;  // LOW, MEDIUM, HIGH, CRITICAL
    private String status;    // TODO, IN_PROGRESS, IN_REVIEW, DONE
    private Integer storyPoints;
    private LocalDate dueDate;
    private BigDecimal estimatedHours;
    private BigDecimal actualHours;
    
    private String reporterName;
    private String reporterEmail;
    
    private UUID assigneeId;
    private String assigneeName;
    private String assigneeEmail;
    private String assigneeAvatar;
    
    private Double rankValue;
    private Integer subtaskCount;

    private UUID parentId;
    private String parentKey;
    
    private UUID epicId;
    private String epicKey;
    private String epicName;
    private String epicColour;

    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
    
    private List<IssueCommentDto> comments;
}
