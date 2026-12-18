package com.hdung7903.erp.modules.release.dto;

import lombok.Builder;
import lombok.Data;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

@Data
@Builder
public class ReleaseDto {
    private UUID id;
    private UUID projectId;
    private String projectKey;
    private String version;
    private String name;
    private String description;
    private LocalDate releaseDate;
    private String status;
    private int issueCount;
    private int doneCount;
    private List<IssueRef> issues;

    @Data
    @Builder
    public static class IssueRef {
        private UUID id;
        private String issueKey;
        private String title;
        private String issueType;
        private String status;
    }
}
