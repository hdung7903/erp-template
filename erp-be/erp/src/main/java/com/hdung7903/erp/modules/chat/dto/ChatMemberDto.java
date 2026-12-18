package com.hdung7903.erp.modules.chat.dto;

import lombok.Builder;
import lombok.Data;

import java.util.UUID;

@Data
@Builder
public class ChatMemberDto {
    private UUID userId;
    private String fullName;
    private String role;
}
