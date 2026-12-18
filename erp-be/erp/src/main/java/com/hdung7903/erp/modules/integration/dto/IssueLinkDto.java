package com.hdung7903.erp.modules.integration.dto;

import lombok.Builder;
import lombok.Data;

import java.time.LocalDateTime;
import java.util.UUID;

@Data
@Builder
public class IssueLinkDto {
    private UUID id;
    private String linkType;
    private String ref;
    private String title;
    private String url;
    private String author;
    private String state;
    private LocalDateTime updatedAt;
}
