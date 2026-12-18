package com.hdung7903.erp.modules.billing.repository;

import com.hdung7903.erp.modules.billing.entity.ClientContract;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.UUID;

public interface ClientContractRepository extends JpaRepository<ClientContract, UUID> {

    @Query("""
            SELECT c FROM ClientContract c JOIN FETCH c.client JOIN FETCH c.project
            WHERE (:clientId IS NULL OR c.client.id = :clientId)
              AND (:projectId IS NULL OR c.project.id = :projectId)
            ORDER BY c.createdAt DESC""")
    List<ClientContract> search(@Param("clientId") UUID clientId, @Param("projectId") UUID projectId);

    boolean existsByClientId(UUID clientId);
}
