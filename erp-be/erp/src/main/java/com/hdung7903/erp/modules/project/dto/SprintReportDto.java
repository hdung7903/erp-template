package com.hdung7903.erp.modules.project.dto;

import lombok.*;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class SprintReportDto {
    private UUID sprintId;
    private String sprintName;
    private String goal;
    private String status;
    private LocalDateTime startDate;
    private LocalDateTime endDate;
    private Integer capacityPoints;
    /**
     * True when the sprint started or completed before snapshots existed (pre-V31): committed/added/removed
     * and the incomplete list cannot be reconstructed, so the numbers only reflect what is still in the sprint.
     */
    private boolean legacyData;

    private int committedPoints;
    private int committedIssues;
    private int addedPoints;
    private int addedIssues;
    private int removedPoints;
    private int removedIssues;
    private int completedPoints;
    private int completedIssues;
    private int incompletePoints;
    private int incompleteIssues;

    private List<SprintReportItem> committed;
    private List<SprintReportItem> added;
    private List<SprintReportItem> removed;
    private List<SprintReportItem> completed;
    private List<SprintReportItem> incomplete;

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class SprintReportItem {
        private UUID issueId;
        private String issueKey;
        private String title;
        private String status;
        private int storyPoints;
    }
}
