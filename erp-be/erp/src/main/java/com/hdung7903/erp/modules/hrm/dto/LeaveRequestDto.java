package com.hdung7903.erp.modules.hrm.dto;

import lombok.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.UUID;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class LeaveRequestDto {
    private UUID id;
    private UUID userId;
    private String employeeName;
    private String leaveType;
    private LocalDateTime startDate;
    private LocalDateTime endDate;
    private BigDecimal totalDays;
    private String reason;
    private UUID handoverPersonId;
    private String handoverPersonName;
    private String status; // PENDING, APPROVED_BY_PM, APPROVED, REJECTED
    private UUID approvedById;
    private String approvedByName;
    private LocalDateTime createdAt;
}
