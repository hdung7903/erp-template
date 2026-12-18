package com.hdung7903.erp.modules.user.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.*;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CreateRoleRequest {
    @NotBlank(message = "Tên vai trò không được để trống")
    private String name;
    private String description;
}
