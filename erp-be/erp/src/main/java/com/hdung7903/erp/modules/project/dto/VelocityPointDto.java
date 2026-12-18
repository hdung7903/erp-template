package com.hdung7903.erp.modules.project.dto;

import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class VelocityPointDto {
    private String sprintName;
    private int committedPoints;
    private int completedPoints;
}
