package com.hdung7903.erp.modules.billing.service;

import com.hdung7903.erp.modules.billing.dto.ExchangeRateDto;
import com.hdung7903.erp.modules.billing.dto.ExchangeRateRequest;
import com.hdung7903.erp.modules.billing.entity.ExchangeRate;
import com.hdung7903.erp.modules.billing.repository.ExchangeRateRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.NoSuchElementException;
import java.util.Optional;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class ExchangeRateService {

    private final ExchangeRateRepository repository;

    @Transactional(readOnly = true)
    public List<ExchangeRateDto> list() {
        return repository.findAllByOrderByRateDateDescCurrencyAsc().stream().map(this::toDto).toList();
    }

    @Transactional
    public ExchangeRateDto create(ExchangeRateRequest req) {
        String currency = normalize(req.getCurrency());
        if (repository.existsByCurrencyAndRateDate(currency, req.getRateDate())) {
            throw new IllegalStateException("Đã có tỷ giá " + currency + " cho ngày này.");
        }
        return toDto(repository.save(ExchangeRate.builder().currency(currency)
                .rateDate(req.getRateDate()).rateToVnd(req.getRateToVnd()).build()));
    }

    @Transactional
    public ExchangeRateDto update(UUID id, ExchangeRateRequest req) {
        ExchangeRate r = repository.findById(id).orElseThrow(() -> new NoSuchElementException("Tỷ giá không tồn tại."));
        String currency = normalize(req.getCurrency());
        boolean keyChanged = !r.getCurrency().equals(currency) || !r.getRateDate().equals(req.getRateDate());
        if (keyChanged && repository.existsByCurrencyAndRateDate(currency, req.getRateDate())) {
            throw new IllegalStateException("Đã có tỷ giá " + currency + " cho ngày này.");
        }
        r.setCurrency(currency);
        r.setRateDate(req.getRateDate());
        r.setRateToVnd(req.getRateToVnd());
        return toDto(repository.save(r));
    }

    @Transactional
    public void delete(UUID id) {
        if (!repository.existsById(id)) throw new NoSuchElementException("Tỷ giá không tồn tại.");
        repository.deleteById(id);
    }

    /** VND per 1 unit of {@code currency} using the latest rate on or before {@code date}; empty when none. */
    @Transactional(readOnly = true)
    public Optional<BigDecimal> rateOnOrBefore(String currency, LocalDate date) {
        if (ExchangeRate.REPORTING_CURRENCY.equals(currency)) return Optional.of(BigDecimal.ONE);
        return repository.findFirstByCurrencyAndRateDateLessThanEqualOrderByRateDateDesc(currency, date)
                .map(ExchangeRate::getRateToVnd);
    }

    private static String normalize(String currency) {
        String c = currency.trim().toUpperCase();
        if (ExchangeRate.REPORTING_CURRENCY.equals(c)) {
            throw new IllegalArgumentException("VND là tiền tệ báo cáo, không cần tỷ giá.");
        }
        return c;
    }

    private ExchangeRateDto toDto(ExchangeRate r) {
        return ExchangeRateDto.builder().id(r.getId()).currency(r.getCurrency())
                .rateDate(r.getRateDate()).rateToVnd(r.getRateToVnd()).build();
    }
}
