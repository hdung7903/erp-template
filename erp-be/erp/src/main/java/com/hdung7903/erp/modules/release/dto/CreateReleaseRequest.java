package com.hdung7903.erp.modules.release.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;

import java.time.LocalDate;

@Data
public class CreateReleaseRequest {
    @NotBlank @Size(max = 50) private String version;
    @Size(max = 200) private String name;
    private String description;
    private LocalDate releaseDate;
}
