package com.hdung7903.erp.modules.payroll.dto;

import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

/** Period totals (summary cards and the Excel footer). */
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class PayrollTotalsDto {
    private int employees;
    private BigDecimal grossIncome;
    private BigDecimal insurance;
    private BigDecimal personalIncomeTax;
    private BigDecimal bonuses;
    private BigDecimal deductions;
    private BigDecimal netPay;
}
