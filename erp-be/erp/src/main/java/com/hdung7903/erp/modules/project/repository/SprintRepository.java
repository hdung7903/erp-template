package com.hdung7903.erp.modules.project.repository;

import com.hdung7903.erp.modules.project.entity.Sprint;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.UUID;

@Repository
public interface SprintRepository extends JpaRepository<Sprint, UUID> {
    java.util.List<Sprint> findByProjectId(UUID projectId);
    java.util.Optional<Sprint> findFirstByProjectIdAndStatus(UUID projectId, String status);

    @org.springframework.data.jpa.repository.Query("SELECT s FROM Sprint s JOIN FETCH s.project WHERE s.status = :status")
    java.util.List<Sprint> findByStatusWithProject(@org.springframework.data.repository.query.Param("status") String status);
}
