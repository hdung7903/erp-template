package com.hdung7903.erp.modules.billing.entity;

import com.hdung7903.erp.modules.project.entity.Project;
import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.UUID;

/** Commercial contract with a client for a project (distinct from HR employment contracts). */
@Entity
@EntityListeners(com.hdung7903.erp.shared.audit.AuditListener.class)
@Table(name = "client_contracts")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ClientContract {
    public static final String FIXED_PRICE = "FIXED_PRICE";
    public static final String TIME_MATERIALS = "TIME_MATERIALS";

    @Id
    @GeneratedValue(strategy = GenerationType.AUTO)
    private UUID id;
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "client_id", nullable = false)
    private Client client;
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "project_id", nullable = false)
    private Project project;
    @Column(nullable = false, length = 200)
    private String name;
    @Column(name = "contract_type", nullable = false, length = 20)
    private String contractType;
    @Column(name = "fixed_value")
    private BigDecimal fixedValue;
    @Column(name = "hourly_rate")
    private BigDecimal hourlyRate;
    @Column(nullable = false, length = 3)
    @Builder.Default
    private String currency = "VND";
    @Column(name = "start_date")
    private LocalDate startDate;
    @Column(name = "end_date")
    private LocalDate endDate;
    @Column(nullable = false, length = 20)
    @Builder.Default
    private String status = "ACTIVE";
    @Column(name = "created_at", nullable = false, updatable = false)
    @Builder.Default
    private LocalDateTime createdAt = LocalDateTime.now();
}
