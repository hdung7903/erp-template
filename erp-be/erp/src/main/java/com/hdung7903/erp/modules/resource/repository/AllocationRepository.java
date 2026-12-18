package com.hdung7903.erp.modules.resource.repository;

import com.hdung7903.erp.modules.resource.entity.Allocation;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

public interface AllocationRepository extends JpaRepository<Allocation, UUID> {

    @Query("""
            SELECT a FROM Allocation a JOIN FETCH a.user JOIN FETCH a.project
            WHERE (:projectId IS NULL OR a.project.id = :projectId)
            ORDER BY a.startDate, a.user.fullName""")
    List<Allocation> findAllWithFilter(@Param("projectId") UUID projectId);

    @Query("""
            SELECT a FROM Allocation a JOIN FETCH a.user JOIN FETCH a.project
            WHERE a.startDate <= :to AND a.endDate >= :from""")
    List<Allocation> findOverlapping(@Param("from") LocalDate from, @Param("to") LocalDate to);

    @Query("""
            SELECT COALESCE(SUM(a.percent), 0) FROM Allocation a
            WHERE a.user.id = :userId AND a.startDate <= :to AND a.endDate >= :from""")
    long sumPercentOverlapping(@Param("userId") UUID userId, @Param("from") LocalDate from, @Param("to") LocalDate to);
}
