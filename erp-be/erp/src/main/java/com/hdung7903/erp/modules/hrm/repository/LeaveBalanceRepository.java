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

    /** Race-safe first-time insert (uq_user_year); returns 0 when another transaction already created the row. */
    @org.springframework.data.jpa.repository.Modifying(flushAutomatically = true, clearAutomatically = false)
    @org.springframework.data.jpa.repository.Query(nativeQuery = true, value =
            "INSERT INTO leave_balances (id, user_id, year, total_allowed, used, remaining, created_at, updated_at) "
            + "VALUES (:id, :userId, :year, :total, 0, :total, NOW(), NOW()) ON CONFLICT (user_id, year) DO NOTHING")
    int insertIfAbsent(@org.springframework.data.repository.query.Param("id") UUID id,
                       @org.springframework.data.repository.query.Param("userId") UUID userId,
                       @org.springframework.data.repository.query.Param("year") int year,
                       @org.springframework.data.repository.query.Param("total") java.math.BigDecimal total);
}
