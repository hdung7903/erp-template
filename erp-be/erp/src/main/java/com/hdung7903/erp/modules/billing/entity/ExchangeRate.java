package com.hdung7903.erp.modules.billing.entity;

import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.UUID;

/** 1 unit of {@code currency} = {@code rateToVnd} VND, effective from {@code rateDate}. */
@Entity
@Table(name = "exchange_rates")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ExchangeRate {
    public static final String REPORTING_CURRENCY = "VND";

    @Id
    @GeneratedValue(strategy = GenerationType.AUTO)
    private UUID id;
    @Column(nullable = false, length = 3)
    private String currency;
    @Column(name = "rate_date", nullable = false)
    private LocalDate rateDate;
    @Column(name = "rate_to_vnd", nullable = false, precision = 18, scale = 6)
    private BigDecimal rateToVnd;
    @Column(name = "created_at", nullable = false, updatable = false)
    @Builder.Default
    private LocalDateTime createdAt = LocalDateTime.now();
}
