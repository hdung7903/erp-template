package com.hdung7903.erp.modules.payroll.repository;

import com.hdung7903.erp.modules.payroll.entity.PayrollAdjustment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface PayrollAdjustmentRepository extends JpaRepository<PayrollAdjustment, UUID> {
    @Query("SELECT a FROM PayrollAdjustment a JOIN FETCH a.user WHERE a.period.id = :periodId ORDER BY a.createdAt")
    List<PayrollAdjustment> findByPeriod(@Param("periodId") UUID periodId);

    @Query("SELECT a FROM PayrollAdjustment a JOIN FETCH a.user WHERE a.period.id = :periodId AND a.user.id = :userId ORDER BY a.createdAt")
    List<PayrollAdjustment> findByPeriodAndUser(@Param("periodId") UUID periodId, @Param("userId") UUID userId);

    @Query("SELECT a FROM PayrollAdjustment a JOIN FETCH a.period JOIN FETCH a.user WHERE a.id = :id")
    Optional<PayrollAdjustment> findWithPeriod(@Param("id") UUID id);
}
