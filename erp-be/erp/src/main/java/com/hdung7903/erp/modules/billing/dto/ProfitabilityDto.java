package com.hdung7903.erp.modules.billing.dto;

import lombok.Builder;
import lombok.Data;

import java.math.BigDecimal;
import java.util.UUID;

/** Revenue vs labour cost for one project (VND). */
@Data
@Builder
public class ProfitabilityDto {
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
