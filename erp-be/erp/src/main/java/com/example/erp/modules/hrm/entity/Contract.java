package com.example.erp.modules.hrm.entity;

import com.example.erp.modules.user.entity.User;
import jakarta.persistence.*;
import lombok.*;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.UUID;

@Entity
@Table(name = "contracts")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Contract {
    @Id
    @GeneratedValue(strategy = GenerationType.AUTO)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Column(name = "contract_code", unique = true, nullable = false, length = 50)
    private String contractCode;

    @Column(name = "contract_type", nullable = false, length = 30)
    private String contractType;

    @Column(name = "start_date", nullable = false)
    private LocalDate startDate;

    @Column(name = "end_date")
    private LocalDate endDate;

    @Column(name = "basic_salary", nullable = false, precision = 15, scale = 2)
    private BigDecimal basicSalary;

    @Column(columnDefinition = "JSONB")
    private String allowances;

    @Column(name = "insurance_info", columnDefinition = "TEXT")
    private String insuranceInfo;

    @Column(name = "salary_effective_date", nullable = false)
    private LocalDate salaryEffectiveDate;

    @Column(nullable = false, length = 20)
    @Builder.Default
    private String status = "ACTIVE";
}
