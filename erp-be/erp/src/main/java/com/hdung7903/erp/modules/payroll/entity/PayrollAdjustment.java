package com.hdung7903.erp.modules.payroll.entity;

import com.hdung7903.erp.modules.user.entity.User;
import com.hdung7903.erp.shared.audit.AuditListener;
import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.UUID;

/** Manual bonus (taxable, added to gross) or deduction (taken from net pay after tax) for one employee. */
@Entity
@Table(name = "payroll_adjustments")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@EntityListeners(AuditListener.class)
public class PayrollAdjustment {
    public static final String BONUS = "BONUS";
    public static final String DEDUCTION = "DEDUCTION";

    @Id
    @GeneratedValue(strategy = GenerationType.AUTO)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "period_id", nullable = false)
    private PayrollPeriod period;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Column(name = "adjustment_type", nullable = false, length = 20)
    private String type;

    @Column(nullable = false, precision = 15)
    private BigDecimal amount;

    @Column(nullable = false, length = 255)
    private String reason;

    @Column(name = "created_by", length = 100)
    private String createdBy;

    @Column(name = "created_at", nullable = false, updatable = false)
    @Builder.Default
    private LocalDateTime createdAt = LocalDateTime.now();
}
