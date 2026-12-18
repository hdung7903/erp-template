package com.hdung7903.erp.modules.billing.repository;

import com.hdung7903.erp.modules.billing.entity.ContractMilestone;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface ContractMilestoneRepository extends JpaRepository<ContractMilestone, UUID> {
    List<ContractMilestone> findByContractIdOrderByDueDateAsc(UUID contractId);
}
