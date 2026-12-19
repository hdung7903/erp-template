package com.hdung7903.erp.shared.audit;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.stereotype.Repository;
import java.util.List;
import java.util.UUID;

@Repository
public interface AuditLogRepository extends JpaRepository<AuditLog, UUID>, JpaSpecificationExecutor<AuditLog> {
    List<AuditLog> findByEntityNameAndEntityIdOrderByCreatedAtDesc(String entityName, UUID entityId);
    List<AuditLog> findByUserEmailOrderByCreatedAtDesc(String userEmail);

    @org.springframework.data.jpa.repository.Query("SELECT DISTINCT a.entityName FROM AuditLog a ORDER BY a.entityName")
    List<String> findDistinctEntityNames();
}
