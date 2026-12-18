package com.hdung7903.erp.modules.integration.entity;

import com.hdung7903.erp.modules.issue.entity.Issue;
import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;
import java.util.UUID;

/** A commit or pull request that mentions an issue key (e.g. HDW-12). */
@Entity
@Table(name = "issue_links")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class IssueLink {
    @Id
    @GeneratedValue(strategy = GenerationType.AUTO)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "issue_id", nullable = false)
    private Issue issue;

    @Column(name = "link_type", nullable = false, length = 20)
    private String linkType;

    @Column(nullable = false, length = 100)
    private String ref;

    @Column(length = 500)
    private String title;

    @Column(length = 500)
    private String url;

    @Column(length = 150)
    private String author;

    @Column(length = 20)
    private String state;

    @Column(name = "created_at", nullable = false, updatable = false)
    @Builder.Default
    private LocalDateTime createdAt = LocalDateTime.now();

    @Column(name = "updated_at", nullable = false)
    @Builder.Default
    private LocalDateTime updatedAt = LocalDateTime.now();
}
