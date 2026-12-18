package com.hdung7903.erp.modules.project.dto;

import lombok.*;
import java.time.LocalDate;
import java.util.UUID;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CreateProjectRequest {
    private String name;
    private String projectKey;
    private String description;
    private LocalDate startDate;
    private LocalDate endDate;
    private String methodology; // SCRUM, KANBAN
    private UUID scrumMasterId;
    private UUID productOwnerId;
    private String sprintCycle; // "1", "2", "3", "4" (weeks)
}
