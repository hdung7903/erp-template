package com.hdung7903.erp.modules.billing.dto;

import lombok.Builder;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.UUID;

@Data
@Builder
public class ExchangeRateDto {
    private UUID id;
    private String currency;
    private LocalDate rateDate;
    /** VND per 1 unit of currency. */
    private BigDecimal rateToVnd;
}
