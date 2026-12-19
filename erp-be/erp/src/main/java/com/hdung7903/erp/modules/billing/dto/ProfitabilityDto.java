package com.hdung7903.erp.modules.billing.dto;

import lombok.Builder;
import lombok.Data;

import java.math.BigDecimal;
import java.util.UUID;

/** Revenue vs labour cost for one project, converted to VND. */
@Data
@Builder
public class ProfitabilityDto {
    /** Reporting currency of every monetary field (always VND). */
    private String currency;
    /** True when a contract currency had no exchange rate; revenue/margin fields are then null. */
    private boolean rateMissing;
    /** Human-readable explanation of which currency/date lacks a rate, null when complete. */
    private String rateWarning;
    private UUID projectId;
    private String projectKey;
    private String projectName;
    private String clientName;
    private String contractType;
    private BigDecimal contractValue;
    /** Fixed price: invoiced + paid milestones. T&M: hours x contract rate. */
    private BigDecimal revenue;
    private BigDecimal outstanding;
    private BigDecimal hours;
    private BigDecimal cost;
    private BigDecimal margin;
    /** margin / revenue x 100, null when revenue is zero. */
    private BigDecimal marginPercent;
}
