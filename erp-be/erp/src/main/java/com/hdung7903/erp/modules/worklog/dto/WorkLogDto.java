package com.hdung7903.erp.modules.worklog.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class WorkLogDto {
    private UUID id;
    private UUID issueId;
    private String issueKey;
    private String issueTitle;
    private UUID projectId;
    private String projectKey;
    private UUID userId;
    private String userName;
    private LocalDate workDate;
    private BigDecimal hours;
    private String description;
    private LocalDateTime createdAt;
}
