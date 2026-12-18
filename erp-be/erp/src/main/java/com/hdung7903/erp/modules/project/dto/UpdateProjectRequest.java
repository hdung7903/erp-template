package com.hdung7903.erp.modules.project.dto;

import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.Data;

import java.time.LocalDate;

/** Partial project update; null fields are left unchanged. The project key is immutable. */
@Data
public class UpdateProjectRequest {
    @Size(min = 1, max = 150, message = "Tên dự án phải từ 1 đến 150 ký tự")
    private String name;
    private String description;
    private LocalDate startDate;
    private LocalDate endDate;
    @Pattern(regexp = "PLANNING|ACTIVE|ON_HOLD|COMPLETED|CANCELLED", message = "Trạng thái dự án không hợp lệ")
    private String status;
}
