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
public class PayrollAdjustmentDto {
    private UUID id;
    private UUID periodId;
    private UUID userId;
    private String employeeName;
    private String type;
    private BigDecimal amount;
    private String reason;
    private String createdBy;
    private LocalDateTime createdAt;
}
