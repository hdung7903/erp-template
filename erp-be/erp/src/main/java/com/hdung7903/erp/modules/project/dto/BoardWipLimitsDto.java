package com.hdung7903.erp.modules.project.dto;

import lombok.*;

import java.util.List;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class BoardWipLimitsDto {
    private List<WipLimitDto> limits;
    /** Whether the caller may change the limits (PROJECT_EDIT or project lead). */
    private boolean canEdit;
}
