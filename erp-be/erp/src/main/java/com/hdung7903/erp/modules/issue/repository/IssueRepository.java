package com.hdung7903.erp.modules.issue.repository;

import com.hdung7903.erp.modules.issue.entity.Issue;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import java.util.List;
import java.util.UUID;

@Repository
public interface IssueRepository extends JpaRepository<Issue, UUID>, org.springframework.data.jpa.repository.JpaSpecificationExecutor<Issue> {

    @Override
    @org.springframework.data.jpa.repository.EntityGraph(attributePaths = {"project", "sprint", "assignee", "reporter", "epic"})
    org.springframework.data.domain.Page<Issue> findAll(org.springframework.data.jpa.domain.Specification<Issue> spec, org.springframework.data.domain.Pageable pageable);

    long countByProjectId(UUID projectId);

    @Query("SELECT COALESCE(MAX(i.rankValue), 0) FROM Issue i WHERE i.project.id = :projectId")
    double findMaxRank(@Param("projectId") UUID projectId);

    @Query("SELECT i FROM Issue i LEFT JOIN FETCH i.project LEFT JOIN FETCH i.sprint LEFT JOIN FETCH i.reporter LEFT JOIN FETCH i.assignee WHERE i.parent.id = :parentId ORDER BY i.rankValue")
    List<Issue> findSubtasks(@Param("parentId") UUID parentId);

    long countByParentId(UUID parentId);

    @Query("SELECT i FROM Issue i WHERE i.project.id = :projectId ORDER BY i.rankValue")
    List<Issue> findByProjectOrdered(@Param("projectId") UUID projectId);

    /**
     * Highest numeric suffix of issue keys in a project, including soft-deleted rows,
     * so new keys never collide with deleted issues.
     */
    @Query(value = "SELECT COALESCE(MAX(CAST(SUBSTRING(issue_key FROM '-([0-9]+)$') AS INTEGER)), 0) "
            + "FROM issues WHERE project_id = :projectId", nativeQuery = true)
    int findMaxIssueNumber(@Param("projectId") UUID projectId);

    /** Moves unfinished issues of a sprint to another sprint, or to the backlog when target is null. */
    @org.springframework.data.jpa.repository.Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query(value = "UPDATE issues SET sprint_id = :targetSprintId, updated_at = NOW() "
            + "WHERE sprint_id = :sprintId AND status <> 'DONE' AND deleted = false", nativeQuery = true)
    int moveUnfinishedIssues(@Param("sprintId") UUID sprintId, @Param("targetSprintId") UUID targetSprintId);

    /** Returns every issue of a sprint to the backlog; rank_value is left untouched. */
    @org.springframework.data.jpa.repository.Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query(value = "UPDATE issues SET sprint_id = NULL, updated_at = NOW() WHERE sprint_id = :sprintId AND deleted = false",
            nativeQuery = true)
    int detachIssuesFromSprint(@Param("sprintId") UUID sprintId);

    @Query("SELECT i FROM Issue i LEFT JOIN FETCH i.project LEFT JOIN FETCH i.sprint LEFT JOIN FETCH i.reporter LEFT JOIN FETCH i.assignee LEFT JOIN FETCH i.epic WHERE i.project.id = :projectId")
    List<Issue> findByProjectId(@Param("projectId") UUID projectId);

    @Query("SELECT i FROM Issue i LEFT JOIN FETCH i.project LEFT JOIN FETCH i.sprint LEFT JOIN FETCH i.reporter LEFT JOIN FETCH i.assignee LEFT JOIN FETCH i.epic WHERE i.project.id = :projectId AND i.sprint.id = :sprintId")
    List<Issue> findByProjectIdAndSprintId(@Param("projectId") UUID projectId, @Param("sprintId") UUID sprintId);

    @Query("SELECT i FROM Issue i LEFT JOIN FETCH i.project LEFT JOIN FETCH i.sprint LEFT JOIN FETCH i.reporter LEFT JOIN FETCH i.assignee WHERE i.sprint.id = :sprintId")
    List<Issue> findBySprintId(@Param("sprintId") UUID sprintId);

    java.util.Optional<Issue> findByIssueKey(String issueKey);

    @Query("SELECT i FROM Issue i JOIN FETCH i.project WHERE i.assignee.id = :userId AND i.status <> 'DONE' AND i.status <> 'BACKLOG'")
    List<Issue> findOpenByAssignee(@Param("userId") UUID userId);
}
