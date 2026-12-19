package com.hdung7903.erp.shared.audit;

import java.time.LocalDateTime;
import java.util.UUID;

public record AuditLogDto(UUID id, String userEmail, String action, String entityName, UUID entityId,
                          String details, LocalDateTime createdAt) {

    static AuditLogDto from(AuditLog a) {
        return new AuditLogDto(a.getId(), a.getUserEmail(), a.getAction(), a.getEntityName(), a.getEntityId(),
                a.getDetails(), a.getCreatedAt());
    }
}
