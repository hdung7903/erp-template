package com.hdung7903.erp.modules.project.dto;

import lombok.*;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ProjectDto {
    private UUID id;
    private String name;
    private String projectKey;
    private String description;
    private LocalDate startDate;
    private LocalDate endDate;
    private String status; // PLANNING, ACTIVE, ON_HOLD, COMPLETED
    private LocalDateTime createdAt;
    
    private String sprintCycle;
    private String methodology; // SCRUM, KANBAN
    private String scrumMaster;
    private String productOwner;
    private int memberCount;
    private List<ProjectMemberDto> members;
}
