package com.hdung7903.erp.modules.billing.dto;

import jakarta.validation.constraints.*;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.UUID;

@Data
public class CreateContractRequest {
    @NotNull private UUID clientId;
    @NotNull private UUID projectId;
    @NotBlank @Size(max = 200) private String name;
    @NotBlank @Pattern(regexp = "FIXED_PRICE|TIME_MATERIALS") private String contractType;
    @PositiveOrZero private BigDecimal fixedValue;
    @PositiveOrZero private BigDecimal hourlyRate;
    @Pattern(regexp = "[A-Za-z]{3}") private String currency;
    private LocalDate startDate;
    private LocalDate endDate;
}
