package com.hdung7903.erp.modules.user.dto;

import lombok.*;
import java.time.LocalDateTime;
import java.util.UUID;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class RoleDto {
    private UUID id;
    private String name;
    private String description;
    private LocalDateTime createdAt;
}
