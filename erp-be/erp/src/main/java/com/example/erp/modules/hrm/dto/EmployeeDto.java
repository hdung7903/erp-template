package com.example.erp.modules.hrm.dto;

import lombok.*;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class EmployeeDto {
    private UUID id;
    private String fullName;
    private String email;
    private String phone;
    private String department;
    private String role;
    private String level;
    private LocalDate joinDate;
    private List<String> skills;
    private String identityNumber;
    private String bankAccount;
    private String bankName;
    private String status;
}
