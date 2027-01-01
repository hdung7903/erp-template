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
public class PayrollEmployeeDto {
    private UUID userId;
    private String fullName;
    private String email;
    private String departmentName;
    private int dependents;
}
