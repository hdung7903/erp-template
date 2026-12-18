package com.hdung7903.erp.modules.issue.dto;

import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class UpdateIssueStatusRequest {
    private String status; // TODO, IN_PROGRESS, IN_REVIEW, DONE
}
