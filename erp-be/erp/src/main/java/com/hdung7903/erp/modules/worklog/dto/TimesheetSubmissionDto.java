package com.hdung7903.erp.modules.worklog.dto;

import lombok.Builder;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.UUID;

@Data
@Builder
public class TimesheetSubmissionDto {
    private UUID id;
    private UUID userId;
    private String userName;
    private LocalDate weekStart;
    /** NONE when nothing was submitted for that week. */
    private String status;
    private BigDecimal totalHours;
    private LocalDateTime submittedAt;
    private String reviewComment;
    private String reviewedByName;
}
