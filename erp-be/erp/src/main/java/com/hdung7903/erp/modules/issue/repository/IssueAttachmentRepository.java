package com.hdung7903.erp.modules.issue.repository;

import com.hdung7903.erp.modules.issue.entity.IssueAttachment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface IssueAttachmentRepository extends JpaRepository<IssueAttachment, UUID> {
    List<IssueAttachment> findByIssueIdOrderByCreatedAtAsc(UUID issueId);
}
