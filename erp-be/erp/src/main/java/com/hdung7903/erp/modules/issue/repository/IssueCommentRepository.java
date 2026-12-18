package com.hdung7903.erp.modules.issue.repository;

import com.hdung7903.erp.modules.issue.entity.IssueComment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.UUID;

@Repository
public interface IssueCommentRepository extends JpaRepository<IssueComment, UUID> {
    java.util.List<IssueComment> findByIssueIdOrderByCreatedAtAsc(UUID issueId);
}
