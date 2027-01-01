package com.hdung7903.erp.modules.payroll.dto;

import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

/** Payroll configuration. Seeded values are defaults HR must verify, not authoritative legal values. */
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class PayrollSettingsDto {
    private String standardDaysMode;
    private BigDecimal fixedStandardDays;
    private boolean requireTimekeeping;
    private List<String> unpaidLeaveTypes;
    private BigDecimal socialInsuranceRate;
    private BigDecimal healthInsuranceRate;
    private BigDecimal unemploymentInsuranceRate;
    private BigDecimal socialInsuranceCap;
    private BigDecimal unemploymentInsuranceCap;
    private BigDecimal insuranceUnpaidDaysThreshold;
    private BigDecimal personalDeduction;
    private BigDecimal dependentDeduction;
    private List<TaxBracketDto> taxBrackets;
    private LocalDateTime updatedAt;
    private String updatedBy;
}
