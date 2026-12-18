package com.hdung7903.erp.modules.issue.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;
import java.util.UUID;

/** Directed link between two issues: {@code source BLOCKS target} or {@code source RELATES target}. */
@Entity
@Table(name = "issue_relations")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class IssueRelation {
    public static final String BLOCKS = "BLOCKS";
    public static final String RELATES = "RELATES";

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "source_issue_id")
    private Issue source;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "target_issue_id")
    private Issue target;

    @Column(name = "relation_type", nullable = false, length = 20)
    private String relationType;

    @Column(name = "created_at", nullable = false, updatable = false)
    @Builder.Default
    private LocalDateTime createdAt = LocalDateTime.now();
}
