package com.hdung7903.erp.modules.epic.dto;

import lombok.Builder;
import lombok.Data;

import java.time.LocalDateTime;
import java.util.UUID;

@Data
@Builder
public class EpicDto {
    private UUID id;
    private UUID projectId;
    private String projectKey;
    private String epicKey;
    private String name;
    private String description;
    private String colour;
    private String status; // OPEN, IN_PROGRESS, DONE
    private int issueCount;
    private int doneIssueCount;
    private int storyPoints;
    private int doneStoryPoints;
    private LocalDateTime createdAt;
}
