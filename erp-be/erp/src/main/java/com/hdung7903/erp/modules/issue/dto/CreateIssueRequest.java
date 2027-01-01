package com.hdung7903.erp.modules.issue.dto;

import lombok.*;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.UUID;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CreateIssueRequest {
    private UUID projectId;
    private UUID sprintId;
    /** When true the issue goes to the product backlog instead of the running sprint. */
    private Boolean backlog;
    private String title;
    private String description;
    private String issueType; // EPIC, STORY, TASK, BUG
    private String priority;  // LOW, MEDIUM, HIGH, CRITICAL
    private Integer storyPoints;
    private LocalDate dueDate;
    private BigDecimal estimatedHours;
    private UUID assigneeId;
    private UUID parentId;
    private UUID epicId;
}
