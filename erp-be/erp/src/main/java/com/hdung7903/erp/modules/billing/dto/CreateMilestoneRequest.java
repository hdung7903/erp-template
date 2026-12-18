package com.hdung7903.erp.modules.billing.dto;

import jakarta.validation.constraints.*;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDate;

@Data
public class CreateMilestoneRequest {
    @NotBlank @Size(max = 200) private String name;
    @NotNull @PositiveOrZero private BigDecimal amount;
    private LocalDate dueDate;
}
