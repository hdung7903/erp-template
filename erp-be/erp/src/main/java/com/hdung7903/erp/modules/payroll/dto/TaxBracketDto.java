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
public class TaxBracketDto {
    @jakarta.validation.constraints.Positive(message = "Ngưỡng trên phải lớn hơn 0")
    private BigDecimal upperBound;

    @jakarta.validation.constraints.NotNull(message = "Thuế suất không được để trống")
    @jakarta.validation.constraints.DecimalMin(value = "0", message = "Thuế suất không âm")
    @jakarta.validation.constraints.DecimalMax(value = "0.99", message = "Thuế suất phải nhỏ hơn 100%")
    private BigDecimal rate;
}
