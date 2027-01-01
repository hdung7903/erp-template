package com.hdung7903.erp.modules.payroll.dto;

import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class UpdatePayrollSettingsRequest {
    @NotNull
    @Pattern(regexp = "WEEKDAYS|MON_TO_SAT|FIXED", message = "Chế độ ngày công không hợp lệ")
    private String standardDaysMode;

    @NotNull
    @DecimalMin(value = "1", message = "Ngày công chuẩn tối thiểu là 1")
    @DecimalMax(value = "31", message = "Ngày công chuẩn tối đa là 31")
    private BigDecimal fixedStandardDays;

    @NotNull
    private Boolean requireTimekeeping;

    @NotNull
    @Size(max = 10)
    private List<@Pattern(regexp = "[A-Za-z_]{1,30}", message = "Loại nghỉ không hợp lệ") String> unpaidLeaveTypes;

    @NotNull @DecimalMin("0") @DecimalMax("0.5")
    private BigDecimal socialInsuranceRate;

    @NotNull @DecimalMin("0") @DecimalMax("0.5")
    private BigDecimal healthInsuranceRate;

    @NotNull @DecimalMin("0") @DecimalMax("0.5")
    private BigDecimal unemploymentInsuranceRate;

    @NotNull @DecimalMin("0") @DecimalMax("10000000000")
    private BigDecimal socialInsuranceCap;

    @NotNull @DecimalMin("0") @DecimalMax("10000000000")
    private BigDecimal unemploymentInsuranceCap;

    @NotNull @DecimalMin("0") @DecimalMax("31")
    private BigDecimal insuranceUnpaidDaysThreshold;

    @NotNull @DecimalMin("0") @DecimalMax("10000000000")
    private BigDecimal personalDeduction;

    @NotNull @DecimalMin("0") @DecimalMax("10000000000")
    private BigDecimal dependentDeduction;

    @NotNull
    @Size(min = 1, max = 15, message = "Biểu thuế cần từ 1 đến 15 bậc")
    private List<@Valid @NotNull TaxBracketDto> taxBrackets;
}
