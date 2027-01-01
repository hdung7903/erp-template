package com.hdung7903.erp.modules.payroll.service;

import com.hdung7903.erp.modules.payroll.dto.PayrollSettingsDto;
import com.hdung7903.erp.modules.payroll.dto.TaxBracketDto;
import com.hdung7903.erp.modules.payroll.dto.UpdatePayrollSettingsRequest;
import com.hdung7903.erp.modules.payroll.entity.PayrollSettings;
import com.hdung7903.erp.modules.payroll.entity.PayrollTaxBracket;
import com.hdung7903.erp.modules.payroll.repository.PayrollSettingsRepository;
import com.hdung7903.erp.modules.payroll.repository.PayrollTaxBracketRepository;
import com.hdung7903.erp.modules.user.entity.User;
import com.hdung7903.erp.shared.audit.AuditLogService;
import com.hdung7903.erp.shared.demo.DemoLockdown;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;

/**
 * Reads and updates the payroll configuration. The seeded values (V34) are the author's best
 * understanding of Vietnamese rules at the time of writing; HR must verify them. Under demo lockdown the
 * configuration is read-only, like system settings, so visitors cannot break the shared demo.
 */
@Service
@RequiredArgsConstructor
public class PayrollSettingsService {

    private final PayrollSettingsRepository settingsRepository;
    private final PayrollTaxBracketRepository bracketRepository;
    private final AuditLogService auditLogService;

    @Value("${app.demo.lockdown:false}")
    private boolean demoLockdown;

    @Transactional(readOnly = true)
    public PayrollSettingsDto get() {
        return toDto(load(), bracketRepository.findAllByOrderBySortOrderAsc());
    }

    /** Rules for the calculator, read in the caller's transaction. */
    @Transactional(readOnly = true)
    public PayrollCalculator.Rules rules() {
        PayrollSettings s = load();
        List<PayrollCalculator.TaxBracket> brackets = bracketRepository.findAllByOrderBySortOrderAsc().stream()
                .map(b -> new PayrollCalculator.TaxBracket(b.getUpperBound(), b.getRate())).toList();
        return new PayrollCalculator.Rules(
                PayrollCalculator.StandardDaysMode.valueOf(s.getStandardDaysMode()),
                s.getFixedStandardDays(), Boolean.TRUE.equals(s.getRequireTimekeeping()),
                leaveTypes(s.getUnpaidLeaveTypes()),
                s.getSocialInsuranceRate(), s.getHealthInsuranceRate(), s.getUnemploymentInsuranceRate(),
                s.getSocialInsuranceCap(), s.getUnemploymentInsuranceCap(), s.getInsuranceUnpaidDaysThreshold(),
                s.getPersonalDeduction(), s.getDependentDeduction(), brackets);
    }

    @Transactional
    public PayrollSettingsDto update(UpdatePayrollSettingsRequest r, User actor) {
        if (demoLockdown) {
            throw new DemoLockdown.LockedException();
        }
        validateBrackets(r.getTaxBrackets());
        PayrollSettings s = load();
        s.setStandardDaysMode(r.getStandardDaysMode());
        s.setFixedStandardDays(r.getFixedStandardDays());
        s.setRequireTimekeeping(r.getRequireTimekeeping());
        s.setUnpaidLeaveTypes(String.join(",", leaveTypes(String.join(",", r.getUnpaidLeaveTypes()))));
        s.setSocialInsuranceRate(r.getSocialInsuranceRate());
        s.setHealthInsuranceRate(r.getHealthInsuranceRate());
        s.setUnemploymentInsuranceRate(r.getUnemploymentInsuranceRate());
        s.setSocialInsuranceCap(whole(r.getSocialInsuranceCap()));
        s.setUnemploymentInsuranceCap(whole(r.getUnemploymentInsuranceCap()));
        s.setInsuranceUnpaidDaysThreshold(r.getInsuranceUnpaidDaysThreshold());
        s.setPersonalDeduction(whole(r.getPersonalDeduction()));
        s.setDependentDeduction(whole(r.getDependentDeduction()));
        s.setUpdatedAt(LocalDateTime.now());
        s.setUpdatedBy(actor != null ? actor.getEmail() : "SYSTEM");
        settingsRepository.save(s);

        bracketRepository.deleteAllInBatch();
        bracketRepository.flush();
        List<PayrollTaxBracket> saved = new ArrayList<>();
        int order = 1;
        for (TaxBracketDto b : r.getTaxBrackets()) {
            saved.add(PayrollTaxBracket.builder().sortOrder(order++)
                    .upperBound(b.getUpperBound() == null ? null : whole(b.getUpperBound()))
                    .rate(b.getRate()).build());
        }
        saved = bracketRepository.saveAll(saved);

        auditLogService.saveLog(actor != null ? actor.getId() : null, actor != null ? actor.getEmail() : "SYSTEM",
                "UPDATE_PAYROLL_CFG", "PayrollSettings", s.getId(), "Cập nhật cấu hình lương và biểu thuế TNCN.");
        return toDto(s, saved);
    }

    /** Brackets must have strictly increasing upper bounds and end with one open-ended bracket. */
    static void validateBrackets(List<TaxBracketDto> brackets) {
        if (brackets == null || brackets.isEmpty()) {
            throw new IllegalArgumentException("Biểu thuế cần ít nhất 1 bậc.");
        }
        BigDecimal previous = BigDecimal.ZERO;
        for (int i = 0; i < brackets.size(); i++) {
            TaxBracketDto b = brackets.get(i);
            boolean lastOne = i == brackets.size() - 1;
            if (b.getUpperBound() == null) {
                if (!lastOne) throw new IllegalArgumentException("Chỉ bậc cuối được bỏ trống ngưỡng trên.");
                continue;
            }
            if (lastOne) throw new IllegalArgumentException("Bậc cuối phải bỏ trống ngưỡng trên (không giới hạn).");
            if (b.getUpperBound().compareTo(previous) <= 0) {
                throw new IllegalArgumentException("Ngưỡng trên của các bậc phải tăng dần.");
            }
            previous = b.getUpperBound();
        }
    }

    static Set<String> leaveTypes(String csv) {
        Set<String> out = new LinkedHashSet<>();
        if (csv == null) return out;
        Arrays.stream(csv.split(",")).map(s -> s.trim().toUpperCase(Locale.ROOT)).filter(s -> !s.isEmpty()).forEach(out::add);
        return out;
    }

    private PayrollSettings load() {
        return settingsRepository.findById(PayrollSettings.SINGLETON_ID)
                .orElseThrow(() -> new IllegalStateException("Chưa có cấu hình lương (migration V34)."));
    }

    private static BigDecimal whole(BigDecimal v) {
        return v.setScale(0, java.math.RoundingMode.HALF_UP);
    }

    private static PayrollSettingsDto toDto(PayrollSettings s, List<PayrollTaxBracket> brackets) {
        return PayrollSettingsDto.builder()
                .standardDaysMode(s.getStandardDaysMode())
                .fixedStandardDays(s.getFixedStandardDays())
                .requireTimekeeping(Boolean.TRUE.equals(s.getRequireTimekeeping()))
                .unpaidLeaveTypes(new ArrayList<>(leaveTypes(s.getUnpaidLeaveTypes())))
                .socialInsuranceRate(s.getSocialInsuranceRate())
                .healthInsuranceRate(s.getHealthInsuranceRate())
                .unemploymentInsuranceRate(s.getUnemploymentInsuranceRate())
                .socialInsuranceCap(s.getSocialInsuranceCap())
                .unemploymentInsuranceCap(s.getUnemploymentInsuranceCap())
                .insuranceUnpaidDaysThreshold(s.getInsuranceUnpaidDaysThreshold())
                .personalDeduction(s.getPersonalDeduction())
                .dependentDeduction(s.getDependentDeduction())
                .taxBrackets(brackets.stream()
                        .map(b -> TaxBracketDto.builder().upperBound(b.getUpperBound()).rate(b.getRate()).build()).toList())
                .updatedAt(s.getUpdatedAt())
                .updatedBy(s.getUpdatedBy())
                .build();
    }
}
