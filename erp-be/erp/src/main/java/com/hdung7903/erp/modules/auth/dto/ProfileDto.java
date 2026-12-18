package com.hdung7903.erp.modules.auth.dto;

import lombok.*;
import java.time.LocalDate;
import java.util.UUID;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ProfileDto {
    private UUID id;
    private String email;
    private String fullName;
    private String phoneNumber;
    private String bankAccount;
    private String identityNumber;
    private String avatarUrl;
    private LocalDate joinDate;
    private String roleName;
    private String departmentName;
    private String levelName;
}
