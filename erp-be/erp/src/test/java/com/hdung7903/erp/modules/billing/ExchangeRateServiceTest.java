package com.hdung7903.erp.modules.billing;

import com.hdung7903.erp.modules.billing.dto.ExchangeRateDto;
import com.hdung7903.erp.modules.billing.dto.ExchangeRateRequest;
import com.hdung7903.erp.modules.billing.entity.ExchangeRate;
import com.hdung7903.erp.modules.billing.repository.ExchangeRateRepository;
import com.hdung7903.erp.modules.billing.service.ExchangeRateService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class ExchangeRateServiceTest {

    @Mock ExchangeRateRepository repository;
    @InjectMocks ExchangeRateService service;

    private ExchangeRateRequest req(String cur, BigDecimal rate) {
        ExchangeRateRequest r = new ExchangeRateRequest();
        r.setCurrency(cur);
        r.setRateDate(LocalDate.of(2026, 1, 1));
        r.setRateToVnd(rate);
        return r;
    }

    @Test
    void createNormalizesCurrencyAndRejectsDuplicates() {
        when(repository.existsByCurrencyAndRateDate("USD", LocalDate.of(2026, 1, 1))).thenReturn(false, true);
        when(repository.save(any(ExchangeRate.class))).thenAnswer(i -> i.getArgument(0));

        ExchangeRateDto dto = service.create(req("usd", BigDecimal.valueOf(25_000)));
        assertEquals("USD", dto.getCurrency());
        assertThrows(IllegalStateException.class, () -> service.create(req("USD", BigDecimal.ONE)));
    }

    @Test
    void vndCannotHaveARate() {
        assertThrows(IllegalArgumentException.class, () -> service.create(req("vnd", BigDecimal.ONE)));
    }

    @Test
    void vndRateIsOneAndOthersUseLatestOnOrBefore() {
        LocalDate d = LocalDate.of(2026, 5, 5);
        assertEquals(BigDecimal.ONE, service.rateOnOrBefore("VND", d).orElseThrow());
        when(repository.findFirstByCurrencyAndRateDateLessThanEqualOrderByRateDateDesc("USD", d))
                .thenReturn(Optional.of(ExchangeRate.builder().currency("USD").rateDate(d.minusDays(3))
                        .rateToVnd(BigDecimal.valueOf(25_100)).build()));
        assertEquals(BigDecimal.valueOf(25_100), service.rateOnOrBefore("USD", d).orElseThrow());
        assertTrue(service.rateOnOrBefore("EUR", d).isEmpty());
    }

    @Test
    void deleteMissingRateFails() {
        UUID id = UUID.randomUUID();
        when(repository.existsById(id)).thenReturn(false);
        assertThrows(java.util.NoSuchElementException.class, () -> service.delete(id));
    }
}
