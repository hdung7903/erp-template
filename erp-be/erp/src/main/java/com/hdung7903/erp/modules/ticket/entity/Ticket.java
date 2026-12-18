package com.hdung7903.erp.modules.ticket.entity;

import com.hdung7903.erp.shared.audit.AuditListener;
import org.hibernate.annotations.SQLDelete;
import org.hibernate.annotations.SQLRestriction;
import com.hdung7903.erp.modules.user.entity.User;
import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;
import java.util.UUID;

@Entity
@Table(name = "tickets")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@SQLDelete(sql = "UPDATE tickets SET deleted = true WHERE id = ?")
@SQLRestriction("deleted = false")
@EntityListeners(AuditListener.class)
public class Ticket {

    @Id
    @GeneratedValue(strategy = GenerationType.AUTO)
    private UUID id;

    @Column(name = "deleted", nullable = false)
    @Builder.Default
    private Boolean deleted = false;

    @Column(nullable = false, length = 255)
    private String title;

    @Column(columnDefinition = "TEXT")
    private String description;

    @Column(nullable = false, length = 30)
    private String category; // HARDWARE, SOFTWARE, ACCESS_REQUEST, ACCOUNT_REQUEST, etc.

    @Column(nullable = false, length = 20)
    @Builder.Default
    private String priority = "MEDIUM"; // LOW, MEDIUM, HIGH, URGENT

    @Column(nullable = false, length = 20)
    @Builder.Default
    private String status = "NEW"; // NEW, IN_PROGRESS, RESOLVED, CLOSED

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "creator_id", nullable = false)
    private User creator;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "assignee_id")
    private User assignee;

    @Column(name = "created_at", nullable = false, updatable = false)
    @Builder.Default
    private LocalDateTime createdAt = LocalDateTime.now();

    @Column(name = "updated_at", nullable = false)
    @Builder.Default
    private LocalDateTime updatedAt = LocalDateTime.now();

    // Account Request Details
    @Column(name = "account_action", length = 20)
    private String accountAction; // CREATE, LOCK

    @Column(name = "target_full_name", length = 100)
    private String targetFullName;

    @Column(name = "target_email", length = 100)
    private String targetEmail;

    @Column(name = "target_role", length = 100)
    private String targetRole;

    @Column(name = "target_system_role", length = 50)
    private String targetSystemRole;

    @Column(name = "target_level", length = 50)
    private String targetLevel;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "target_user_id")
    private User targetUser; // For LOCK action

    @Column(name = "file_url", length = 255)
    private String fileUrl;

    @Column(name = "file_name", length = 150)
    private String fileName;

    /** Service desk: the client this request came from (billing.clients), if any. */
    @Column(name = "client_id")
    private UUID clientId;

    /** Service desk: the engineering issue this ticket was converted into. */
    @Column(name = "issue_id")
    private UUID issueId;
}
