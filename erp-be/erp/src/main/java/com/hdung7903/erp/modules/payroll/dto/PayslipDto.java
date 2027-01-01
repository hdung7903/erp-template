package com.hdung7903.erp.modules.payroll.dto;

import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

/** A payslip with its full breakdown. Only returned to PAYROLL_VIEW holders or to its owner once released. */
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class PayslipDto {
    private UUID id;
    private UUID periodId;
    private int year;
    private int month;
    private String periodStatus;
    private UUID userId;
    private String employeeName;
    private String employeeEmail;
    private String departmentName;
    private String contractCode;
    private BigDecimal baseSalary;
    private BigDecimal standardDays;
    private BigDecimal workedDays;
    private BigDecimal paidLeaveDays;
    private BigDecimal unpaidLeaveDays;
    private BigDecimal payableDays;
    private BigDecimal proratedSalary;
    private BigDecimal allowanceTotal;
    private BigDecimal bonusTotal;
    private BigDecimal deductionTotal;
    private BigDecimal grossIncome;
    private BigDecimal insuranceSalary;
    private BigDecimal socialInsurance;
    private BigDecimal healthInsurance;
    private BigDecimal unemploymentInsurance;
    private BigDecimal insuranceTotal;
    private int dependents;
    private BigDecimal familyDeduction;
    private BigDecimal taxableIncome;
    private BigDecimal assessableIncome;
    private BigDecimal personalIncomeTax;
    private BigDecimal netPay;
    private List<PayslipLineDto> allowances;
    private List<PayslipSegmentDto> segments;
    private List<PayslipTaxSliceDto> taxSlices;
    private List<PayrollAdjustmentDto> adjustments;
    private List<String> warnings;

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class PayslipLineDto {
        private String name;
        private BigDecimal amount;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class PayslipSegmentDto {
        private LocalDate from;
        private LocalDate to;
        private String contractCode;
        private BigDecimal basicSalary;
        private BigDecimal payableDays;
        private BigDecimal amount;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class PayslipTaxSliceDto {
        private BigDecimal from;
        private BigDecimal to;
        private BigDecimal rate;
        private BigDecimal taxableAmount;
        private BigDecimal tax;
    }
}
