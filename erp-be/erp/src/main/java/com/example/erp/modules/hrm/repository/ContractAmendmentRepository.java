package com.example.erp.modules.hrm.repository;

import com.example.erp.modules.hrm.entity.ContractAmendment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.UUID;

@Repository
public interface ContractAmendmentRepository extends JpaRepository<ContractAmendment, UUID> {
}
