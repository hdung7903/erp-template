package com.hdung7903.erp.modules.hrm.dto;

import lombok.*;
import java.math.BigDecimal;
import java.util.UUID;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class LeaveBalanceDto {
    private UUID id;
    private UUID userId;
    private Integer year;
    private BigDecimal totalAllowed;
    private BigDecimal used;
    private BigDecimal remaining;
}
