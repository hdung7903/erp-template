package com.hdung7903.erp.modules.integration.repository;

import com.hdung7903.erp.modules.integration.entity.IssueLink;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface IssueLinkRepository extends JpaRepository<IssueLink, UUID> {
    List<IssueLink> findByIssueIdOrderByCreatedAtDesc(UUID issueId);

    Optional<IssueLink> findByIssueIdAndLinkTypeAndRef(UUID issueId, String linkType, String ref);
}
