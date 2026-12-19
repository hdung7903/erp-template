package com.hdung7903.erp.shared.audit;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;
import java.util.UUID;

@Repository
public interface AuditLogRepository extends JpaRepository<AuditLog, UUID>, org.springframework.data.jpa.repository.JpaSpecificationExecutor<AuditLog> {

    @org.springframework.data.jpa.repository.Query("select distinct a.entityName from AuditLog a order by a.entityName")
    List<String> findDistinctEntityNames();

    List<AuditLog> findByEntityNameAndEntityIdOrderByCreatedAtDesc(String entityName, UUID entityId);
    List<AuditLog> findByUserEmailOrderByCreatedAtDesc(String userEmail);
}
