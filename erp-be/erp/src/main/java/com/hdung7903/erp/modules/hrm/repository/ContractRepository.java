package com.hdung7903.erp.modules.hrm.repository;

import com.hdung7903.erp.modules.hrm.entity.Contract;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;
import java.util.UUID;

@Repository
public interface ContractRepository extends JpaRepository<Contract, UUID> {
    @EntityGraph(attributePaths = {"user"})
    List<Contract> findByUserId(UUID userId);

    @EntityGraph(attributePaths = {"user"})
    List<Contract> findByUserIdAndStatus(UUID userId, String status);

    @EntityGraph(attributePaths = {"user"})
    List<Contract> findByStatus(String status);

    @EntityGraph(attributePaths = {"user"})
    List<Contract> findByStatusAndEndDateBetween(String status, java.time.LocalDate from, java.time.LocalDate to);

    @Override
    @EntityGraph(attributePaths = {"user"})
    List<Contract> findAll();

    /** Contracts whose [startDate, endDate] overlaps [from, to]; cancelled or draft contracts never count for payroll. */
    @org.springframework.data.jpa.repository.Query("""
            SELECT c FROM Contract c JOIN FETCH c.user u
            WHERE c.startDate <= :to AND (c.endDate IS NULL OR c.endDate >= :from)
              AND UPPER(c.status) NOT IN ('CANCELLED', 'DRAFT')""")
    List<Contract> findOverlapping(@org.springframework.data.repository.query.Param("from") java.time.LocalDate from,
                                   @org.springframework.data.repository.query.Param("to") java.time.LocalDate to);
}
