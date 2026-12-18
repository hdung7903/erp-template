package com.hdung7903.erp.modules.project.dto;

import lombok.*;
import java.util.UUID;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ProjectMemberDto {
    private UUID id;
    private UUID userId;
    private String fullName;
    private String email;
    private String role; // SCRUM_MASTER, PRODUCT_OWNER, DEVELOPER, QA
}
