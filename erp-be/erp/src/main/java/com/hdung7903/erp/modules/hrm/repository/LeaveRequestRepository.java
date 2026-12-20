package com.hdung7903.erp.modules.hrm.repository;

import com.hdung7903.erp.modules.hrm.entity.LeaveRequest;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;
import java.util.UUID;

@Repository
public interface LeaveRequestRepository extends JpaRepository<LeaveRequest, UUID> {
    @EntityGraph(attributePaths = {"user", "handoverPerson", "approvedBy"})
    List<LeaveRequest> findByUserId(UUID userId);

    @EntityGraph(attributePaths = {"user", "handoverPerson", "approvedBy"})
    List<LeaveRequest> findByStatus(String status);

    @Override
    @EntityGraph(attributePaths = {"user", "handoverPerson", "approvedBy"})
    List<LeaveRequest> findAll();

    @org.springframework.data.jpa.repository.Query("""
            SELECT l FROM LeaveRequest l JOIN FETCH l.user
            WHERE l.status = 'APPROVED' AND l.startDate <= :to AND l.endDate >= :from""")
    List<LeaveRequest> findApprovedOverlapping(
            @org.springframework.data.repository.query.Param("from") java.time.LocalDateTime from,
            @org.springframework.data.repository.query.Param("to") java.time.LocalDateTime to);

    /** Row-locks the request so concurrent approve/reject calls on the same request serialise. */
    @org.springframework.data.jpa.repository.Lock(jakarta.persistence.LockModeType.PESSIMISTIC_WRITE)
    @org.springframework.data.jpa.repository.Query("SELECT l FROM LeaveRequest l WHERE l.id = :id")
    java.util.Optional<LeaveRequest> findByIdForUpdate(@org.springframework.data.repository.query.Param("id") UUID id);

    /** Days of annual leave already requested but not yet deducted from the balance. */
    @org.springframework.data.jpa.repository.Query("""
            SELECT COALESCE(SUM(l.totalDays), 0) FROM LeaveRequest l
            WHERE l.user.id = :userId AND UPPER(l.leaveType) = 'ANNUAL'
              AND l.status IN ('PENDING', 'APPROVED_BY_PM')
              AND l.startDate >= :from AND l.startDate < :to""")
    java.math.BigDecimal sumOpenAnnualDays(
            @org.springframework.data.repository.query.Param("userId") UUID userId,
            @org.springframework.data.repository.query.Param("from") java.time.LocalDateTime from,
            @org.springframework.data.repository.query.Param("to") java.time.LocalDateTime to);
}
