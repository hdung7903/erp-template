package com.hdung7903.erp.modules.hrm.repository;

import com.hdung7903.erp.modules.hrm.entity.LeaveBalance;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface LeaveBalanceRepository extends JpaRepository<LeaveBalance, UUID> {
    /** Locked read: balance changes (deduct/refund) must not interleave. */
    @org.springframework.data.jpa.repository.Lock(jakarta.persistence.LockModeType.PESSIMISTIC_WRITE)
    Optional<LeaveBalance> findByUserIdAndYear(UUID userId, Integer year);
}
