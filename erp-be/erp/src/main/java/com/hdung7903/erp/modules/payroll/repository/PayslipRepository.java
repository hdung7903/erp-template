package com.hdung7903.erp.modules.payroll.repository;

import com.hdung7903.erp.modules.payroll.entity.Payslip;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface PayslipRepository extends JpaRepository<Payslip, UUID> {
    @Query("SELECT s FROM Payslip s JOIN FETCH s.period JOIN FETCH s.user WHERE s.id = :id")
    Optional<Payslip> findWithPeriod(@Param("id") UUID id);

    @Query("SELECT s FROM Payslip s JOIN FETCH s.period JOIN FETCH s.user WHERE s.period.id = :periodId ORDER BY s.employeeName")
    List<Payslip> findByPeriod(@Param("periodId") UUID periodId);

    @Query("""
            SELECT s FROM Payslip s JOIN FETCH s.period p JOIN FETCH s.user
            WHERE s.user.id = :userId AND p.status IN :statuses
            ORDER BY p.year DESC, p.month DESC""")
    List<Payslip> findByUserAndStatuses(@Param("userId") UUID userId, @Param("statuses") Collection<String> statuses);

    long countByPeriodId(UUID periodId);

    @Modifying(flushAutomatically = true)
    @Query("DELETE FROM Payslip s WHERE s.period.id = :periodId")
    int deleteByPeriod(@Param("periodId") UUID periodId);
}
