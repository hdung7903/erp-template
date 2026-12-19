package com.hdung7903.erp.modules.billing.dto;

import lombok.Builder;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

@Data
@Builder
public class ContractDto {
    private UUID id;
    private UUID clientId;
    private String clientName;
    private UUID projectId;
    private String projectKey;
    private String name;
    private String contractType;
    private BigDecimal fixedValue;
    private BigDecimal hourlyRate;
    private LocalDate startDate;
    private LocalDate endDate;
    private String status;
    /** ISO currency of fixedValue, hourlyRate and milestone amounts. */
    private String currency;
    private List<MilestoneDto> milestones;

    @Data
    @Builder
    public static class MilestoneDto {
        private UUID id;
        private String name;
        private BigDecimal amount;
        private LocalDate dueDate;
        private String status;
    }
}
