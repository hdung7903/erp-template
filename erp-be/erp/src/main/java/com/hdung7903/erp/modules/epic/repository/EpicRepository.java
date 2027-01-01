package com.hdung7903.erp.modules.epic.repository;

import com.hdung7903.erp.modules.epic.entity.Epic;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.UUID;

public interface EpicRepository extends JpaRepository<Epic, UUID> {

    @Query("SELECT e FROM Epic e JOIN FETCH e.project WHERE e.project.id = :projectId ORDER BY e.createdAt")
    List<Epic> findByProject(@Param("projectId") UUID projectId);

    /**
     * Progress roll-up per epic of a project: [epicId, issues, doneIssues, storyPoints, doneStoryPoints].
     * Soft-deleted issues are excluded by the entity's restriction.
     */
    @Query("SELECT i.epic.id, COUNT(i), "
            + "SUM(CASE WHEN i.status = 'DONE' THEN 1 ELSE 0 END), "
            + "COALESCE(SUM(i.storyPoints), 0), "
            + "COALESCE(SUM(CASE WHEN i.status = 'DONE' THEN i.storyPoints ELSE 0 END), 0) "
            + "FROM Issue i WHERE i.project.id = :projectId AND i.epic IS NOT NULL GROUP BY i.epic.id")
    List<Object[]> progressByProject(@Param("projectId") UUID projectId);

    /** Highest numeric suffix of epic keys in a project, including soft-deleted rows. */
    @Query(value = "SELECT COALESCE(MAX(CAST(SUBSTRING(epic_key FROM '-E([0-9]+)$') AS INTEGER)), 0) "
            + "FROM epics WHERE project_id = :projectId", nativeQuery = true)
    int findMaxEpicNumber(@Param("projectId") UUID projectId);

    /** Detaches every issue from an epic (used when the epic is deleted). */
    @org.springframework.data.jpa.repository.Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query(value = "UPDATE issues SET epic_id = NULL, updated_at = NOW() WHERE epic_id = :epicId", nativeQuery = true)
    int detachIssues(@Param("epicId") UUID epicId);
}
