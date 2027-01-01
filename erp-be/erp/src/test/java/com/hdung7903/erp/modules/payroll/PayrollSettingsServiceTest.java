package com.hdung7903.erp.modules.payroll;

import com.hdung7903.erp.modules.payroll.dto.TaxBracketDto;
import com.hdung7903.erp.modules.payroll.dto.UpdatePayrollSettingsRequest;
import com.hdung7903.erp.modules.payroll.entity.PayrollSettings;
import com.hdung7903.erp.modules.payroll.entity.PayrollTaxBracket;
import com.hdung7903.erp.modules.payroll.repository.PayrollSettingsRepository;
import com.hdung7903.erp.modules.payroll.repository.PayrollTaxBracketRepository;
import com.hdung7903.erp.modules.payroll.service.PayrollCalculator;
import com.hdung7903.erp.modules.payroll.service.PayrollSettingsService;
import com.hdung7903.erp.modules.user.entity.User;
import com.hdung7903.erp.shared.audit.AuditLogService;
import com.hdung7903.erp.shared.demo.DemoLockdown;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

class PayrollSettingsServiceTest {

    PayrollSettingsRepository settingsRepo = mock(PayrollSettingsRepository.class);
    PayrollTaxBracketRepository bracketRepo = mock(PayrollTaxBracketRepository.class);
    AuditLogService audit = mock(AuditLogService.class);
    PayrollSettingsService service = new PayrollSettingsService(settingsRepo, bracketRepo, audit);
    User actor = User.builder().id(UUID.randomUUID()).email("hr@x.vn").build();

    PayrollSettings seeded() {
        return PayrollSettings.builder().id(PayrollSettings.SINGLETON_ID).standardDaysMode("WEEKDAYS")
                .fixedStandardDays(new BigDecimal("22")).requireTimekeeping(true).unpaidLeaveTypes("UNPAID, sick")
                .socialInsuranceRate(new BigDecimal("0.08")).healthInsuranceRate(new BigDecimal("0.015"))
                .unemploymentInsuranceRate(new BigDecimal("0.01")).socialInsuranceCap(new BigDecimal("46800000"))
                .unemploymentInsuranceCap(new BigDecimal("99200000")).insuranceUnpaidDaysThreshold(new BigDecimal("14"))
                .personalDeduction(new BigDecimal("11000000")).dependentDeduction(new BigDecimal("4400000"))
                .updatedAt(LocalDateTime.now()).build();
    }

    static TaxBracketDto b(Long upper, String rate) {
        return new TaxBracketDto(upper == null ? null : BigDecimal.valueOf(upper), new BigDecimal(rate));
    }

    UpdatePayrollSettingsRequest request(List<TaxBracketDto> brackets) {
        return UpdatePayrollSettingsRequest.builder().standardDaysMode("FIXED").fixedStandardDays(new BigDecimal("26"))
                .requireTimekeeping(false).unpaidLeaveTypes(List.of("unpaid", "UNPAID", " maternity "))
                .socialInsuranceRate(new BigDecimal("0.08")).healthInsuranceRate(new BigDecimal("0.015"))
                .unemploymentInsuranceRate(new BigDecimal("0.01")).socialInsuranceCap(new BigDecimal("46800000.4"))
                .unemploymentInsuranceCap(new BigDecimal("99200000")).insuranceUnpaidDaysThreshold(new BigDecimal("14"))
                .personalDeduction(new BigDecimal("15500000")).dependentDeduction(new BigDecimal("6200000"))
                .taxBrackets(brackets).build();
    }

    @Test
    void rulesNormaliseLeaveTypes() {
        when(settingsRepo.findById(PayrollSettings.SINGLETON_ID)).thenReturn(Optional.of(seeded()));
        when(bracketRepo.findAllByOrderBySortOrderAsc()).thenReturn(List.of(
                PayrollTaxBracket.builder().sortOrder(1).upperBound(new BigDecimal("5000000")).rate(new BigDecimal("0.05")).build(),
                PayrollTaxBracket.builder().sortOrder(2).rate(new BigDecimal("0.1")).build()));
        PayrollCalculator.Rules r = service.rules();
        assertThat(r.unpaidLeaveTypes()).containsExactlyInAnyOrder("UNPAID", "SICK");
        assertThat(r.mode()).isEqualTo(PayrollCalculator.StandardDaysMode.WEEKDAYS);
        assertThat(r.brackets()).hasSize(2);
        assertThat(service.get().getTaxBrackets()).hasSize(2);
    }

    @Test
    void updateReplacesBracketsAndAudits() {
        when(settingsRepo.findById(PayrollSettings.SINGLETON_ID)).thenReturn(Optional.of(seeded()));
        when(bracketRepo.saveAll(anyList())).thenAnswer(i -> i.getArgument(0));
        var dto = service.update(request(List.of(b(10_000_000L, "0.05"), b(null, "0.1"))), actor);
        assertThat(dto.getStandardDaysMode()).isEqualTo("FIXED");
        assertThat(dto.getUnpaidLeaveTypes()).containsExactly("UNPAID", "MATERNITY");
        assertThat(dto.getSocialInsuranceCap()).isEqualByComparingTo("46800000");
        assertThat(dto.getPersonalDeduction()).isEqualByComparingTo("15500000");
        assertThat(dto.getUpdatedBy()).isEqualTo("hr@x.vn");
        assertThat(dto.getTaxBrackets()).hasSize(2);
        verify(bracketRepo).deleteAllInBatch();
        verify(audit).saveLog(eq(actor.getId()), eq("hr@x.vn"), eq("UPDATE_PAYROLL_CFG"), eq("PayrollSettings"), any(), anyString());
    }

    @Test
    void demoLockdownMakesSettingsReadOnly() {
        ReflectionTestUtils.setField(service, "demoLockdown", true);
        assertThatThrownBy(() -> service.update(request(List.of(b(null, "0.1"))), actor))
                .isInstanceOf(DemoLockdown.LockedException.class);
        verify(settingsRepo, never()).save(any());
    }

    @Test
    void bracketsMustIncreaseAndEndOpen() {
        when(settingsRepo.findById(PayrollSettings.SINGLETON_ID)).thenReturn(Optional.of(seeded()));
        assertThatThrownBy(() -> service.update(request(List.of()), actor)).isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> service.update(request(List.of(b(5L, "0.05"))), actor))
                .hasMessageContaining("Bậc cuối");
        assertThatThrownBy(() -> service.update(request(List.of(b(null, "0.05"), b(null, "0.1"))), actor))
                .hasMessageContaining("Chỉ bậc cuối");
        assertThatThrownBy(() -> service.update(request(List.of(b(10L, "0.05"), b(10L, "0.1"), b(null, "0.2"))), actor))
                .hasMessageContaining("tăng dần");
        verify(settingsRepo, never()).save(any());
    }

    @Test
    void missingSeedRowIsAClearError() {
        when(settingsRepo.findById(any())).thenReturn(Optional.empty());
        assertThatThrownBy(service::get).isInstanceOf(IllegalStateException.class);
    }
}
