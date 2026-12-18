package com.hdung7903.erp.modules.user.entity;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;
import java.util.UUID;

@Entity
@Table(name = "job_levels")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class JobLevel {

    @Id
    @GeneratedValue(strategy = GenerationType.AUTO)
    private UUID id;

    @Column(nullable = false, length = 50)
    private String name;

    @Column(unique = true, nullable = false, length = 20)
    private String code;

    @Column(length = 255)
    private String description;

    /** Internal hourly cost (VND) used for project labour-cost reports. */
    @Column(name = "hourly_rate", nullable = false, precision = 12, scale = 2)
    @Builder.Default
    private java.math.BigDecimal hourlyRate = java.math.BigDecimal.ZERO;

    @Column(name = "created_at", nullable = false, updatable = false)
    @Builder.Default
    private LocalDateTime createdAt = LocalDateTime.now();
}
