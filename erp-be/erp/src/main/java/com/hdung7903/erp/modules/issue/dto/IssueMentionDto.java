package com.hdung7903.erp.modules.issue.dto;

import lombok.*;
import java.util.UUID;

/** A project member mentioned in a comment; {@code handle} is the part of the email before '@'. */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class IssueMentionDto {
    private UUID userId;
    private String handle;
    private String fullName;
}
