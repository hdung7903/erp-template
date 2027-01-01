package com.hdung7903.erp.modules.epic.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class CreateEpicRequest {
    @NotBlank(message = "Tên epic không được để trống")
    @Size(max = 150, message = "Tên epic tối đa 150 ký tự")
    private String name;
    @Size(max = 10000, message = "Mô tả epic tối đa 10000 ký tự")
    private String description;
    @Pattern(regexp = "#[0-9A-Fa-f]{6}", message = "Màu phải có dạng #RRGGBB")
    private String colour;
}
