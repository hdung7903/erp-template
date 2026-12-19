package com.hdung7903.erp.modules.issue.repository;

import com.hdung7903.erp.modules.issue.entity.IssueCommentMention;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Collection;
import java.util.List;
import java.util.UUID;

@Repository
public interface IssueCommentMentionRepository extends JpaRepository<IssueCommentMention, UUID> {
    List<IssueCommentMention> findByCommentIdIn(Collection<UUID> commentIds);
}
