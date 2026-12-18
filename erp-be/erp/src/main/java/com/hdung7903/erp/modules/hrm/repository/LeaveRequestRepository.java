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
}
