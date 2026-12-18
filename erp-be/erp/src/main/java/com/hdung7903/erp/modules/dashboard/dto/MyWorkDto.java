package com.hdung7903.erp.modules.dashboard.dto;

import lombok.Builder;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

@Data
@Builder
public class MyWorkDto {
    private BigDecimal hoursThisWeek;
    private int targetHours;
    private int overdueCount;
    private List<Item> openIssues;

    @Data
    @Builder
    public static class Item {
        private UUID id;
        private String issueKey;
        private String projectKey;
        private String title;
        private String status;
        private String priority;
        private LocalDate dueDate;
        private boolean overdue;
    }
}
