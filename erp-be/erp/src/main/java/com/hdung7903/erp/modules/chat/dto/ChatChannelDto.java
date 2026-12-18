package com.hdung7903.erp.modules.chat.dto;

import lombok.*;
import java.util.UUID;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ChatChannelDto {
    private UUID id;
    private String name;
    private Boolean isPrivate;
    private UUID projectId;
    private String projectKey;
}
