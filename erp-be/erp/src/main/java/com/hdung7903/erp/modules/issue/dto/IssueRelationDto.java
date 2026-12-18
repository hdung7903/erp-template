package com.hdung7903.erp.modules.issue.dto;

import lombok.Builder;
import lombok.Getter;

import java.util.UUID;

/** A relation as seen from one issue: {@code type} is already phrased from that issue's side. */
@Getter
@Builder
public class IssueRelationDto {
    private UUID id;
    /** BLOCKS, BLOCKED_BY or RELATES */
    private String type;
    private UUID issueId;
    private String issueKey;
    private String title;
    private String status;
}
