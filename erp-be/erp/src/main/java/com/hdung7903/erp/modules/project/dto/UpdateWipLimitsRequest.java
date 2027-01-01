package com.hdung7903.erp.modules.project.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import lombok.*;

import java.util.List;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class UpdateWipLimitsRequest {
    @NotNull
    @Valid
    private List<WipLimitDto> limits;
}
