package com.hdung7903.erp.modules.billing.repository;

import com.hdung7903.erp.modules.billing.entity.ExchangeRate;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface ExchangeRateRepository extends JpaRepository<ExchangeRate, UUID> {

    Optional<ExchangeRate> findFirstByCurrencyAndRateDateLessThanEqualOrderByRateDateDesc(String currency, LocalDate date);

    boolean existsByCurrencyAndRateDate(String currency, LocalDate date);

    List<ExchangeRate> findAllByOrderByRateDateDescCurrencyAsc();
}
