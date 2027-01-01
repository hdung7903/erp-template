package com.hdung7903.erp.modules.project.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import lombok.*;

/** One column limit; a null {@code limit} means "no limit" for that status. */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class WipLimitDto {
    @NotBlank
    private String status;
    @Min(1)
    @Max(999)
    private Integer limit;
}
