package com.hdung7903.erp.modules.user.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.*;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CreatePermissionRequest {
    @NotBlank(message = "Tên quyền không được để trống")
    private String name;

    @NotBlank(message = "Mã quyền không được để trống")
    private String code;

    private String category;
    private String description;
}
