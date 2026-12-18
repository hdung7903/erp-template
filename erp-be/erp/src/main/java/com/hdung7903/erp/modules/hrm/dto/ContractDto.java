package com.hdung7903.erp.modules.hrm.dto;

import lombok.*;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.UUID;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ContractDto {
    private UUID id;
    private UUID userId;
    private String employeeName;
    private String contractCode;
    private String contractType; // PROBATION, FIXED_TERM, PERMANENT
    private LocalDate startDate;
    private LocalDate endDate; // null if Vô thời hạn (PERMANENT)
    private BigDecimal basicSalary;
    private String allowances; // JSON format
    private String insuranceInfo;
    private LocalDate salaryEffectiveDate;
    private String status; // ACTIVE, EXPIRED, TERMINATED
}
