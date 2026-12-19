package com.hdung7903.erp.shared.audit;

import jakarta.persistence.*;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import java.util.UUID;

@Component
@Slf4j
public class AuditListener {

    private static ObjectProvider<AuditLogService> auditLogService;

    @Autowired
    public void setAuditLogService(ObjectProvider<AuditLogService> service) {
        AuditListener.auditLogService = service;
    }

    @PostPersist
    public void postPersist(Object entity) {
        logAction(entity, "CREATE");
    }

    @PostUpdate
    public void postUpdate(Object entity) {
        String action = "UPDATE";
        try {
            var deletedField = entity.getClass().getDeclaredField("deleted");
            deletedField.setAccessible(true);
            Boolean deleted = (Boolean) deletedField.get(entity);
            if (Boolean.TRUE.equals(deleted)) {
                action = "DELETE";
            }
        } catch (Exception e) {
            // Ignore
        }
        logAction(entity, action);
    }

    @PostRemove
    public void postRemove(Object entity) {
        logAction(entity, "DELETE");
    }

    private void logAction(Object entity, String action) {
        if (entity instanceof AuditLog) {
            return;
        }

        try {
            UUID entityId = null;
            try {
                var idField = entity.getClass().getDeclaredField("id");
                idField.setAccessible(true);
                entityId = (UUID) idField.get(entity);
            } catch (Exception e) {
                // Ignore
            }

            if (entityId == null) {
                return;
            }

            String entityName = entity.getClass().getSimpleName();
            String userEmail = "SYSTEM";
            UUID userId = null;

            Authentication auth = SecurityContextHolder.getContext().getAuthentication();
            if (auth != null && auth.isAuthenticated() && !"anonymousUser".equals(auth.getName())) {
                userEmail = auth.getName();
            }

            if (auditLogService != null) {
                String details = String.format("Thực thể %s có ID %s được thao tác %s.", entityName, entityId, action);
                auditLogService.getObject().saveLog(userId, userEmail, action, entityName, entityId, details);
            } else {
                log.warn("AuditLogService is not initialized in AuditListener!");
            }
        } catch (Exception e) {
            log.error("Failed to process audit event for entity: {}", e.getMessage(), e);
        }
    }
}
