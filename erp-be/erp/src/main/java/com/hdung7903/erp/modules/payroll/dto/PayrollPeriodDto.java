package com.hdung7903.erp.modules.payroll.dto;

import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class PayrollPeriodDto {
    private UUID id;
    private int year;
    private int month;
    private String status;
    private LocalDateTime calculatedAt;
    private String calculatedBy;
    private LocalDateTime approvedAt;
    private String approvedBy;
    private LocalDateTime paidAt;
    private String paidBy;
    private String createdBy;
    private LocalDateTime createdAt;
    private PayrollTotalsDto totals;
}
