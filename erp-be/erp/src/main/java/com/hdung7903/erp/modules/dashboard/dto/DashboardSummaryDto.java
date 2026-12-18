package com.hdung7903.erp.modules.dashboard.dto;

import lombok.*;
import java.util.List;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class DashboardSummaryDto {
    private long activeEmployees;
    private long totalProjects;
    private long pendingLeaves;
    private double sprintCompletionRate; // percentage 0..100
    private List<VelocityMonth> velocity;

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class VelocityMonth {
        private String month;        // e.g. "T6"
        private int storyPoints;     // completed story points in that month
        private int taskCompleted;   // count of issues completed in that month
    }
}
