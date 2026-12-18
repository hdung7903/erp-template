package com.hdung7903.erp.modules.user.dto;

import lombok.*;
import java.time.LocalDateTime;
import java.util.UUID;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class PermissionDto {
    private UUID id;
    private String name;
    private String code;
    private String category;
    private String description;
    private LocalDateTime createdAt;
}
