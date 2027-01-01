package com.hdung7903.erp.modules.payroll.entity;

import com.hdung7903.erp.shared.audit.AuditListener;
import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;
import java.util.Set;
import java.util.UUID;

/**
 * One payroll month. State machine: DRAFT -> CALCULATED -> APPROVED -> PAID, plus CALCULATED -> DRAFT
 * (reopen). APPROVED and PAID periods are immutable.
 */
@Entity
@Table(name = "payroll_periods")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@EntityListeners(AuditListener.class)
public class PayrollPeriod {
    public static final String DRAFT = "DRAFT";
    public static final String CALCULATED = "CALCULATED";
    public static final String APPROVED = "APPROVED";
    public static final String PAID = "PAID";
    /** Statuses whose payslips employees may see. */
    public static final Set<String> RELEASED = Set.of(APPROVED, PAID);

    @Id
    @GeneratedValue(strategy = GenerationType.AUTO)
    private UUID id;

    @Column(name = "period_year", nullable = false)
    private Integer year;

    @Column(name = "period_month", nullable = false)
    private Integer month;

    @Column(nullable = false, length = 20)
    @Builder.Default
    private String status = DRAFT;

    @Column(name = "settings_snapshot", columnDefinition = "TEXT")
    private String settingsSnapshot;

    @Column(name = "calculated_at")
    private LocalDateTime calculatedAt;

    @Column(name = "calculated_by", length = 100)
    private String calculatedBy;

    @Column(name = "approved_at")
    private LocalDateTime approvedAt;

    @Column(name = "approved_by", length = 100)
    private String approvedBy;

    @Column(name = "paid_at")
    private LocalDateTime paidAt;

    @Column(name = "paid_by", length = 100)
    private String paidBy;

    @Column(name = "created_by", length = 100)
    private String createdBy;

    @Column(name = "created_at", nullable = false, updatable = false)
    @Builder.Default
    private LocalDateTime createdAt = LocalDateTime.now();

    public boolean isLocked() {
        return RELEASED.contains(status);
    }
}
