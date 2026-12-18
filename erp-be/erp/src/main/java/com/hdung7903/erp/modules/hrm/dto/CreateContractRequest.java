package com.hdung7903.erp.modules.hrm.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.*;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.UUID;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CreateContractRequest {
    @NotNull(message = "Nhân viên không được để trống")
    private UUID userId;

    @NotBlank(message = "Số hợp đồng không được để trống")
    private String contractCode;

    @NotBlank(message = "Loại hợp đồng không được để trống")
    private String contractType; // PROBATION, FIXED_TERM, PERMANENT

    @NotNull(message = "Ngày bắt đầu không được để trống")
    private LocalDate startDate;

    private LocalDate endDate; // optional for PERMANENT

    @NotNull(message = "Lương cơ bản không được để trống")
    private BigDecimal basicSalary;

    private String allowances; // JSON string

    private String insuranceInfo;

    private BigDecimal officialSalaryRef; // Optional, required for PROBATION to validate 85% rule
}
