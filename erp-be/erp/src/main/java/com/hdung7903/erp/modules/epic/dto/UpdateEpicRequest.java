package com.hdung7903.erp.modules.epic.dto;

import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.Data;

/** Partial update: null fields are left unchanged. */
@Data
public class UpdateEpicRequest {
    @Size(min = 1, max = 150, message = "Tên epic phải từ 1 đến 150 ký tự")
    private String name;
    @Size(max = 10000, message = "Mô tả epic tối đa 10000 ký tự")
    private String description;
    @Pattern(regexp = "#[0-9A-Fa-f]{6}", message = "Màu phải có dạng #RRGGBB")
    private String colour;
    @Pattern(regexp = "OPEN|IN_PROGRESS|DONE", flags = Pattern.Flag.CASE_INSENSITIVE, message = "Trạng thái epic không hợp lệ")
    private String status;
}
