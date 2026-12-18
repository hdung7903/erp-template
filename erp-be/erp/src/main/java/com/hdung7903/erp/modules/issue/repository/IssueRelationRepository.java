package com.hdung7903.erp.modules.issue.repository;

import com.hdung7903.erp.modules.issue.entity.IssueRelation;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface IssueRelationRepository extends JpaRepository<IssueRelation, UUID> {

    @Query("SELECT r FROM IssueRelation r JOIN FETCH r.source JOIN FETCH r.target "
            + "WHERE r.source.id = :issueId OR r.target.id = :issueId ORDER BY r.createdAt")
    List<IssueRelation> findAllFor(@Param("issueId") UUID issueId);

    boolean existsBySourceIdAndTargetIdAndRelationType(UUID sourceId, UUID targetId, String type);

    @Query("SELECT r FROM IssueRelation r JOIN FETCH r.source WHERE r.target.id = :issueId AND r.relationType = 'BLOCKS'")
    List<IssueRelation> findBlockers(@Param("issueId") UUID issueId);
}
