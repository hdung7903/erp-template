package com.hdung7903.erp.modules.ticket.dto;

import lombok.*;
import java.util.UUID;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CreateTicketRequest {
    private String title;
    private String description;
    private String category; // HARDWARE, SOFTWARE, ACCOUNT_REQUEST, etc.
    private String priority; // LOW, MEDIUM, HIGH, URGENT

    // Account Request details
    private String accountAction; // CREATE, LOCK
    private String targetFullName;
    private String targetEmail;
    private String targetRole;
    private String targetSystemRole;
    private String targetLevel;
    private UUID targetUserId; // For LOCK action
    private UUID clientId; // CLIENT_REQUEST only
    private String fileUrl;
    private String fileName;
}
