package com.hdung7903.erp.modules.issue.repository;

import com.hdung7903.erp.modules.issue.entity.IssueStatusHistory;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.UUID;

public interface IssueStatusHistoryRepository extends JpaRepository<IssueStatusHistory, UUID> {

    @Query("""
            SELECT h FROM IssueStatusHistory h JOIN FETCH h.issue i
            WHERE i.project.id = :projectId ORDER BY h.changedAt ASC""")
    List<IssueStatusHistory> findByProject(@Param("projectId") UUID projectId);
}
