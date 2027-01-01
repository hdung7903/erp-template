package com.hdung7903.erp.modules.payroll.repository;

import com.hdung7903.erp.modules.payroll.entity.PayrollPeriod;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface PayrollPeriodRepository extends JpaRepository<PayrollPeriod, UUID> {
    Optional<PayrollPeriod> findByYearAndMonth(Integer year, Integer month);

    List<PayrollPeriod> findAllByOrderByYearDescMonthDesc();

    /** Row lock so concurrent calculate/approve/pay calls on one period serialise. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT p FROM PayrollPeriod p WHERE p.id = :id")
    Optional<PayrollPeriod> findByIdForUpdate(@Param("id") UUID id);
}
