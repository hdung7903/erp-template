package com.hdung7903.erp.modules.billing.entity;

import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.UUID;

@Entity
@EntityListeners(com.hdung7903.erp.shared.audit.AuditListener.class)
@Table(name = "contract_milestones")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ContractMilestone {
    @Id
    @GeneratedValue(strategy = GenerationType.AUTO)
    private UUID id;
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "contract_id", nullable = false)
    private ClientContract contract;
    @Column(nullable = false, length = 200)
    private String name;
    @Column(nullable = false)
    private BigDecimal amount;
    @Column(name = "due_date")
    private LocalDate dueDate;
    @Column(nullable = false, length = 20)
    @Builder.Default
    private String status = "PLANNED";
    @Column(name = "created_at", nullable = false, updatable = false)
    @Builder.Default
    private LocalDateTime createdAt = LocalDateTime.now();
}
