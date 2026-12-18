package com.hdung7903.erp.modules.issue.repository;

import com.hdung7903.erp.modules.issue.entity.Issue;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import java.util.List;
import java.util.UUID;

@Repository
public interface IssueRepository extends JpaRepository<Issue, UUID> {
    long countByProjectId(UUID projectId);

    @Query("SELECT i FROM Issue i LEFT JOIN FETCH i.project LEFT JOIN FETCH i.sprint LEFT JOIN FETCH i.reporter LEFT JOIN FETCH i.assignee WHERE i.project.id = :projectId")
    List<Issue> findByProjectId(@Param("projectId") UUID projectId);

    @Query("SELECT i FROM Issue i LEFT JOIN FETCH i.project LEFT JOIN FETCH i.sprint LEFT JOIN FETCH i.reporter LEFT JOIN FETCH i.assignee WHERE i.project.id = :projectId AND i.sprint.id = :sprintId")
    List<Issue> findByProjectIdAndSprintId(@Param("projectId") UUID projectId, @Param("sprintId") UUID sprintId);

    @Query("SELECT i FROM Issue i LEFT JOIN FETCH i.project LEFT JOIN FETCH i.sprint LEFT JOIN FETCH i.reporter LEFT JOIN FETCH i.assignee WHERE i.sprint.id = :sprintId")
    List<Issue> findBySprintId(@Param("sprintId") UUID sprintId);
}
