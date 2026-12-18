package com.hdung7903.erp.modules.resource.dto;

import lombok.Builder;
import lombok.Data;

import java.time.LocalDate;
import java.util.UUID;

@Data
@Builder
public class AllocationDto {
    private UUID id;
    private UUID userId;
    private String userName;
    private UUID projectId;
    private String projectKey;
    private String projectName;
    private Integer percent;
    private LocalDate startDate;
    private LocalDate endDate;
    private String role;
}
