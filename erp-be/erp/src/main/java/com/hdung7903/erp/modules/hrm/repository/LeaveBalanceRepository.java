package com.hdung7903.erp.modules.hrm.repository;

import com.hdung7903.erp.modules.hrm.entity.LeaveBalance;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface LeaveBalanceRepository extends JpaRepository<LeaveBalance, UUID> {
    Optional<LeaveBalance> findByUserIdAndYear(UUID userId, Integer year);
}
