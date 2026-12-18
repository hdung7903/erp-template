package com.hdung7903.erp.modules.dashboard.dto;

import lombok.Builder;
import lombok.Data;

import java.math.BigDecimal;
import java.util.List;

@Data
@Builder
public class ManagerInsightsDto {
    private List<SprintHealth> activeSprints;
    /** People allocated above capacity this week; null when the viewer lacks RESOURCE_VIEW. */
    private Integer overbookedPeople;
    /** Invoiced but unpaid milestones; null when the viewer lacks BILLING_VIEW. */
    private BigDecimal outstandingInvoices;

    @Data
    @Builder
    public static class SprintHealth {
        private String projectKey;
        private String sprintName;
        private int totalPoints;
        private int donePoints;
        private int percentDone;
        private long daysLeft;
        /** True when less is done than the elapsed share of the sprint (with a 15-point tolerance). */
        private boolean atRisk;
    }
}
