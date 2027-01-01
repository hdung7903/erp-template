package com.hdung7903.erp.modules.project.dto;

import lombok.*;
import java.time.LocalDateTime;
import java.util.UUID;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class SprintDto {
    private UUID id;
    private UUID projectId;
    private String name;
    private String goal;
    private LocalDateTime startDate;
    private LocalDateTime endDate;
    private String status; // PLANNING, ACTIVE, COMPLETED
    private int totalIssues;
    private int totalPoints;
    private int completedPoints;
    private Integer capacityPoints;
    private Integer committedPoints;
}
