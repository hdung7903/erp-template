package com.hdung7903.erp.modules.payroll.entity;

import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.util.UUID;

/** One slice of the monthly progressive PIT schedule; {@code upperBound} null means no upper limit. */
@Entity
@Table(name = "payroll_tax_brackets")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class PayrollTaxBracket {
    @Id
    @GeneratedValue(strategy = GenerationType.AUTO)
    private UUID id;

    @Column(name = "sort_order", nullable = false)
    private Integer sortOrder;

    @Column(name = "upper_bound", precision = 15)
    private BigDecimal upperBound;

    @Column(nullable = false, precision = 6, scale = 4)
    private BigDecimal rate;
}
