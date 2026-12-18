package com.hdung7903.erp.modules.issue.repository;

import com.hdung7903.erp.modules.issue.entity.Issue;
import org.springframework.data.jpa.domain.Specification;

import java.util.UUID;

/** Composable filters for the issue search endpoint. Null/blank arguments are ignored. */
public final class IssueSpecifications {

    private IssueSpecifications() {}

    public static Specification<Issue> text(String q) {
        if (q == null || q.isBlank()) return null;
        String like = "%" + escape(q.trim().toLowerCase()) + "%";
        return (root, query, cb) -> cb.or(
                cb.like(cb.lower(root.get("issueKey")), like, '\\'),
                cb.like(cb.lower(root.get("title")), like, '\\'),
                cb.like(cb.lower(cb.coalesce(root.<String>get("description"), "")), like, '\\'));
    }

    public static Specification<Issue> project(UUID projectId) {
        return projectId == null ? null : (root, query, cb) -> cb.equal(root.get("project").get("id"), projectId);
    }

    public static Specification<Issue> projectIn(java.util.Collection<UUID> ids) {
        return ids == null ? null : (root, query, cb) -> ids.isEmpty()
                ? cb.disjunction() : root.get("project").get("id").in(ids);
    }

    public static Specification<Issue> assignee(UUID assigneeId) {
        return assigneeId == null ? null : (root, query, cb) -> cb.equal(root.get("assignee").get("id"), assigneeId);
    }

    public static Specification<Issue> field(String name, String value) {
        return value == null || value.isBlank() ? null : (root, query, cb) -> cb.equal(root.get(name), value.trim());
    }

    private static String escape(String s) {
        return s.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_");
    }
}
