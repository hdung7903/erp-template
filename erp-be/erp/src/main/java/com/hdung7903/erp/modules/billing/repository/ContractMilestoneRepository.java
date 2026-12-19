package com.hdung7903.erp.modules.billing.repository;

import com.hdung7903.erp.modules.billing.entity.ContractMilestone;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.util.Collection;
import java.util.List;
import java.util.UUID;

public interface ContractMilestoneRepository extends JpaRepository<ContractMilestone, UUID> {
    List<ContractMilestone> findByContractIdOrderByDueDateAsc(UUID contractId);

    @org.springframework.data.jpa.repository.Query("SELECT m FROM ContractMilestone m JOIN FETCH m.contract c JOIN FETCH c.client WHERE m.status IN :statuses AND m.dueDate IS NOT NULL AND m.dueDate <= :limit")
    List<ContractMilestone> findDueBy(@org.springframework.data.repository.query.Param("statuses") Collection<String> statuses,
                                      @org.springframework.data.repository.query.Param("limit") LocalDate limit);
}
