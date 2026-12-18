package com.hdung7903.erp.modules.report.dto;

import lombok.Builder;
import lombok.Data;

import java.util.List;

@Data
@Builder
public class CycleTimeDto {
    private int days;
    private int completedCount;
    /** In-progress -> done, in days. */
    private Stats cycleTime;
    /** Created -> done, in days. */
    private Stats leadTime;
    private List<WeeklyThroughput> throughput;
    private List<Item> items;

    @Data
    @Builder
    public static class Stats {
        private Double average;
        private Double median;
        private Double p85;
    }

    @Data
    @Builder
    public static class WeeklyThroughput {
        private String weekStart;
        private int completed;
    }

    @Data
    @Builder
    public static class Item {
        private String issueKey;
        private String title;
        private String issueType;
        private Double cycleDays;
        private Double leadDays;
        private String doneAt;
    }
}
