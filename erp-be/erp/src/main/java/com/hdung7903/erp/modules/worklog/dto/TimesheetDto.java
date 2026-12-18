package com.hdung7903.erp.modules.worklog.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.UUID;

/** Worklogs over a date range plus aggregates for timesheet / cost views. */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class TimesheetDto {
    private LocalDate from;
    private LocalDate to;
    private BigDecimal totalHours;
    /** Estimated labour cost (VND) — only populated for project timesheets. */
    private BigDecimal totalCost;
    /** ISO date -> hours. */
    private Map<LocalDate, BigDecimal> hoursByDate;
    private List<MemberSummary> members;
    private List<WorkLogDto> entries;

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class MemberSummary {
        private UUID userId;
        private String userName;
        private String levelName;
        private BigDecimal hours;
        private BigDecimal hourlyRate;
        private BigDecimal cost;
    }
}
