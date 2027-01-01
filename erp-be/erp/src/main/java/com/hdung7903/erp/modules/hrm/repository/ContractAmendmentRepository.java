package com.hdung7903.erp.modules.hrm.repository;

import com.hdung7903.erp.modules.hrm.entity.ContractAmendment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.UUID;

@Repository
public interface ContractAmendmentRepository extends JpaRepository<ContractAmendment, UUID> {
    @org.springframework.data.jpa.repository.Query("SELECT a FROM ContractAmendment a WHERE a.contract.id IN :ids")
    java.util.List<ContractAmendment> findByContractIds(
            @org.springframework.data.repository.query.Param("ids") java.util.Collection<UUID> ids);
}
