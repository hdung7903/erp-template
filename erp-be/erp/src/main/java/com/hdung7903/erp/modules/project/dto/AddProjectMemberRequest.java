package com.hdung7903.erp.modules.project.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import lombok.Data;

import java.util.UUID;

@Data
public class AddProjectMemberRequest {
    @NotNull(message = "Vui lòng chọn nhân sự")
    private UUID userId;
    @NotNull(message = "Vui lòng chọn vai trò")
    @Pattern(regexp = "PRODUCT_OWNER|SCRUM_MASTER|DEVELOPER|QA|DESIGNER|BA", message = "Vai trò dự án không hợp lệ")
    private String role;
}
