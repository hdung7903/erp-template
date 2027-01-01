package com.hdung7903.erp.modules.payroll.entity;

import com.hdung7903.erp.shared.audit.AuditListener;
import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.UUID;

/** Single-row payroll configuration (id {@link #SINGLETON_ID}). Seeded defaults must be verified by HR. */
@Entity
@Table(name = "payroll_settings")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@EntityListeners(AuditListener.class)
public class PayrollSettings {
    public static final UUID SINGLETON_ID = UUID.fromString("00000000-0000-0000-0000-00000000a001");

    @Id
    private UUID id;

    @Column(name = "standard_days_mode", nullable = false, length = 20)
    private String standardDaysMode;

    @Column(name = "fixed_standard_days", nullable = false, precision = 4, scale = 1)
    private BigDecimal fixedStandardDays;

    @Column(name = "require_timekeeping", nullable = false)
    private Boolean requireTimekeeping;

    @Column(name = "unpaid_leave_types", nullable = false, length = 200)
    private String unpaidLeaveTypes;

    @Column(name = "social_insurance_rate", nullable = false, precision = 6, scale = 4)
    private BigDecimal socialInsuranceRate;

    @Column(name = "health_insurance_rate", nullable = false, precision = 6, scale = 4)
    private BigDecimal healthInsuranceRate;

    @Column(name = "unemployment_insurance_rate", nullable = false, precision = 6, scale = 4)
    private BigDecimal unemploymentInsuranceRate;

    @Column(name = "social_insurance_cap", nullable = false, precision = 15)
    private BigDecimal socialInsuranceCap;

    @Column(name = "unemployment_insurance_cap", nullable = false, precision = 15)
    private BigDecimal unemploymentInsuranceCap;

    @Column(name = "insurance_unpaid_days_threshold", nullable = false, precision = 4, scale = 1)
    private BigDecimal insuranceUnpaidDaysThreshold;

    @Column(name = "personal_deduction", nullable = false, precision = 15)
    private BigDecimal personalDeduction;

    @Column(name = "dependent_deduction", nullable = false, precision = 15)
    private BigDecimal dependentDeduction;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    @Column(name = "updated_by", length = 100)
    private String updatedBy;
}
