package com.hdung7903.erp.modules.resource.dto;

import jakarta.validation.constraints.*;
import lombok.Data;

import java.time.LocalDate;
import java.util.UUID;

@Data
public class CreateAllocationRequest {
    @NotNull private UUID userId;
    @NotNull private UUID projectId;
    @NotNull @Min(1) @Max(100) private Integer percent;
    @NotNull private LocalDate startDate;
    @NotNull private LocalDate endDate;
    @Size(max = 50) private String role;
}
