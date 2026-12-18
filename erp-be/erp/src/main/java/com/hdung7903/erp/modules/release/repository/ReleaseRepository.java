package com.hdung7903.erp.modules.release.repository;

import com.hdung7903.erp.modules.release.entity.Release;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.UUID;

public interface ReleaseRepository extends JpaRepository<Release, UUID> {

    @Query("SELECT r FROM Release r JOIN FETCH r.project WHERE r.project.id = :projectId ORDER BY r.createdAt DESC")
    List<Release> findByProject(@Param("projectId") UUID projectId);

    boolean existsByProjectIdAndVersion(UUID projectId, String version);
}
