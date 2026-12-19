package com.hdung7903.erp.modules.issue.repository;

import com.hdung7903.erp.modules.issue.entity.Issue;
import org.springframework.data.jpa.domain.Specification;

import java.util.UUID;

/** Composable filters for the issue search endpoint. Null/blank arguments are ignored. */
public final class IssueSpecifications {

    private IssueSpecifications() {}

    /**
     * Free-text filter. Words are matched as prefixes through the Postgres full-text index
     * (issue_fts_match, 'simple' config); input without any word character (e.g. "%") falls back
     * to a literal substring match.
     */
    public static Specification<Issue> text(String q) {
        if (q == null || q.isBlank()) return null;
        String tsQuery = toTsQuery(q);
        if (tsQuery == null) {
            String like = "%" + escape(q.trim().toLowerCase()) + "%";
            return (root, query, cb) -> cb.or(
                    cb.like(cb.lower(root.get("issueKey")), like, '\\'),
                    cb.like(cb.lower(root.get("title")), like, '\\'),
                    cb.like(cb.lower(cb.coalesce(root.<String>get("description"), "")), like, '\\'));
        }
        return (root, query, cb) -> {
            // rank best matches first; skipped for the count query (aggregate) which cannot be ordered
            if (query != null && !Long.class.equals(query.getResultType()) && !long.class.equals(query.getResultType())) {
                query.orderBy(
                        cb.desc(cb.function("issue_fts_rank", Float.class, root.get("issueKey"), root.get("title"),
                                root.get("description"), cb.literal(tsQuery))),
                        cb.desc(root.get("createdAt")));
            }
            return cb.isTrue(cb.function("issue_fts_match", Boolean.class,
                    root.get("issueKey"), root.get("title"), root.get("description"), cb.literal(tsQuery)));
        };
    }

    /** True when {@code q} runs through the full-text index, so results are ordered by relevance. */
    public static boolean isRanked(String q) {
        return q != null && !q.isBlank() && toTsQuery(q) != null;
    }

    /** Builds an AND-ed prefix tsquery from letter/digit runs only (safe against tsquery syntax); null if none. */
    static String toTsQuery(String q) {
        java.util.List<String> terms = new java.util.ArrayList<>();
        java.util.regex.Matcher m = java.util.regex.Pattern.compile("[\\p{L}\\p{N}]+").matcher(q);
        while (m.find()) terms.add(m.group().toLowerCase() + ":*");
        return terms.isEmpty() ? null : String.join(" & ", terms);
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
