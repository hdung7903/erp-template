package com.hdung7903.erp.modules.project.dto;

import lombok.Data;

import java.util.UUID;

/** Where unfinished issues go when a sprint is closed: another sprint, or the backlog when null. */
@Data
public class CompleteSprintRequest {
    private UUID moveUnfinishedToSprintId;
}
