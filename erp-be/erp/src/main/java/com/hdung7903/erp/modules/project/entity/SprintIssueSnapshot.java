package com.hdung7903.erp.modules.project.entity;

import jakarta.persistence.*;
import lombok.*;

import java.util.UUID;

/** Issue membership of a sprint frozen at sprint start (START) or completion (END). */
@Entity
@Table(name = "sprint_issue_snapshots")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class SprintIssueSnapshot {

    public static final String START = "START";
    public static final String END = "END";

    @Id
    @GeneratedValue(strategy = GenerationType.AUTO)
    private UUID id;

    @Column(name = "sprint_id", nullable = false)
    private UUID sprintId;

    @Column(name = "issue_id", nullable = false)
    private UUID issueId;

    @Column(nullable = false, length = 10)
    private String phase;

    @Column(name = "issue_key", nullable = false, length = 20)
    private String issueKey;

    @Column(nullable = false, length = 255)
    private String title;

    @Column(nullable = false, length = 20)
    private String status;

    @Column(name = "story_points", nullable = false)
    private int storyPoints;
}
