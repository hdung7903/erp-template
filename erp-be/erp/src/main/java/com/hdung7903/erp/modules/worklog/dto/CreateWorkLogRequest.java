package com.hdung7903.erp.modules.worklog.dto;

import jakarta.validation.constraints.*;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDate;

@Data
public class CreateWorkLogRequest {

    @NotNull(message = "Ngày làm việc không được để trống")
    @PastOrPresent(message = "Không thể ghi nhận giờ cho ngày trong tương lai")
    private LocalDate workDate;

    @NotNull(message = "Số giờ không được để trống")
    @DecimalMin(value = "0.25", message = "Số giờ tối thiểu là 0.25")
    @DecimalMax(value = "24", message = "Số giờ tối đa là 24")
    @Digits(integer = 2, fraction = 2, message = "Số giờ không hợp lệ")
    private BigDecimal hours;

    @Size(max = 500, message = "Mô tả tối đa 500 ký tự")
    private String description;
}
