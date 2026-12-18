package com.hdung7903.erp.modules.hrm.entity;

import com.hdung7903.erp.modules.user.entity.User;
import jakarta.persistence.*;
import lombok.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.UUID;

@Entity
@Table(name = "leave_balances", uniqueConstraints = {
    @UniqueConstraint(columnNames = {"user_id", "year"})
})
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class LeaveBalance {
    @Id
    @GeneratedValue(strategy = GenerationType.AUTO)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Column(nullable = false)
    private Integer year;

    @Column(name = "total_allowed", nullable = false, precision = 3, scale = 1)
    @Builder.Default
    private BigDecimal totalAllowed = new BigDecimal("12.0");

    @Column(nullable = false, precision = 3, scale = 1)
    @Builder.Default
    private BigDecimal used = BigDecimal.ZERO;

    @Column(nullable = false, precision = 3, scale = 1)
    private BigDecimal remaining;

    @Column(name = "created_at", nullable = false, updatable = false)
    @Builder.Default
    private LocalDateTime createdAt = LocalDateTime.now();

    @Column(name = "updated_at", nullable = false)
    @Builder.Default
    private LocalDateTime updatedAt = LocalDateTime.now();
}
