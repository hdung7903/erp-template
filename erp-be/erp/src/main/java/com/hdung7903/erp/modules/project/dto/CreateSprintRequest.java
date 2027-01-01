package com.hdung7903.erp.modules.project.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;

import java.time.LocalDate;

@Data
public class CreateSprintRequest {
    @NotBlank(message = "Tên Sprint không được để trống")
    @Size(max = 100, message = "Tên Sprint tối đa 100 ký tự")
    private String name;
    private String goal;
    private LocalDate startDate;
    private LocalDate endDate;
    @Min(value = 0, message = "Capacity phải >= 0")
    private Integer capacityPoints;
}
