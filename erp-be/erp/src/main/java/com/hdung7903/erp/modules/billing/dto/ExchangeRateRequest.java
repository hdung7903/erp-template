package com.hdung7903.erp.modules.billing.dto;

import jakarta.validation.constraints.*;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDate;

@Data
public class ExchangeRateRequest {
    @NotBlank @Pattern(regexp = "[A-Za-z]{3}") private String currency;
    @NotNull private LocalDate rateDate;
    @NotNull @Positive private BigDecimal rateToVnd;
}
