package com.hdung7903.erp.modules.project.repository;

import com.hdung7903.erp.modules.project.entity.SprintIssueSnapshot;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface SprintIssueSnapshotRepository extends JpaRepository<SprintIssueSnapshot, UUID> {
    List<SprintIssueSnapshot> findBySprintIdAndPhase(UUID sprintId, String phase);
    boolean existsBySprintIdAndPhase(UUID sprintId, String phase);
}
