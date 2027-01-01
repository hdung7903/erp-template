package com.hdung7903.erp.modules.payroll.dto;

import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CreatePayrollPeriodRequest {
    @NotNull @Min(2000) @Max(2100)
    private Integer year;

    @NotNull @Min(1) @Max(12)
    private Integer month;
}
