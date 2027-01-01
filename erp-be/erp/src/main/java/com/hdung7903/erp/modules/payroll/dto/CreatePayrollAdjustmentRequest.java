package com.hdung7903.erp.modules.payroll.dto;

import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

import jakarta.validation.constraints.*;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CreatePayrollAdjustmentRequest {
    @NotNull(message = "Chọn nhân viên")
    private UUID userId;

    @NotNull
    @Pattern(regexp = "BONUS|DEDUCTION", message = "Loại điều chỉnh không hợp lệ")
    private String type;

    @NotNull(message = "Nhập số tiền")
    @DecimalMin(value = "1", message = "Số tiền phải lớn hơn 0")
    @DecimalMax(value = "10000000000", message = "Số tiền quá lớn")
    @Digits(integer = 11, fraction = 0, message = "Số tiền phải là số nguyên VND")
    private BigDecimal amount;

    @NotBlank(message = "Nhập lý do")
    @Size(max = 255, message = "Lý do tối đa 255 ký tự")
    private String reason;
}
