package com.example.erp.modules.hrm.repository;

import com.example.erp.modules.hrm.entity.Contract;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;
import java.util.UUID;

@Repository
public interface ContractRepository extends JpaRepository<Contract, UUID> {
    List<Contract> findByUserId(UUID userId);
    List<Contract> findByUserIdAndStatus(UUID userId, String status);
    List<Contract> findByStatus(String status);
}
