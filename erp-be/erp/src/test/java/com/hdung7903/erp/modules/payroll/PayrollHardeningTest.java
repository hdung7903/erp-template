package com.hdung7903.erp.modules.payroll;

import com.hdung7903.erp.modules.payroll.dto.PayrollAdjustmentDto;
import com.hdung7903.erp.modules.payroll.dto.PayslipDto;
import com.hdung7903.erp.modules.payroll.service.PayrollCalculator;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.Timeout;

import java.lang.reflect.Method;
import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

/** Security review follow-ups: absurd allowance values and the employee's own payslip view. */
class PayrollHardeningTest {

    @Test
    @Timeout(2)
    void hugeExponentAllowanceIsSkippedQuickly() {
        List<String> warnings = new ArrayList<>();
        var lines = PayrollCalculator.parseAllowances("{\"meal\":\"1e10000000\",\"phone\":\"500000\"}", warnings);
        assertThat(lines).hasSize(1);
        assertThat(lines.get(0).amount()).isEqualByComparingTo("500000");
        assertThat(warnings).contains("ALLOWANCE_SKIPPED");
    }

    @Test
    void nonFiniteJsonNumberIsSkipped() {
        List<String> warnings = new ArrayList<>();
        var lines = PayrollCalculator.parseAllowances("{\"meal\":1e999}", warnings);
        assertThat(lines).isEmpty();
        assertThat(warnings).contains("ALLOWANCE_SKIPPED");
    }

    @Test
    void amountAboveTwelveIntegerDigitsIsSkipped_butTwelveDigitsIsKept() {
        List<String> warnings = new ArrayList<>();
        var lines = PayrollCalculator.parseAllowances(
                "[{\"name\":\"big\",\"amount\":1000000000000},{\"name\":\"ok\",\"amount\":999999999999}]", warnings);
        assertThat(lines).hasSize(1);
        assertThat(lines.get(0).name()).isEqualTo("ok");
        assertThat(warnings).contains("ALLOWANCE_SKIPPED");
    }

    @Test
    void veryLongNumericTextIsSkipped() {
        List<String> warnings = new ArrayList<>();
        var lines = PayrollCalculator.parseAllowances("{\"x\":\"" + "1".repeat(5000) + "\"}", warnings);
        assertThat(lines).isEmpty();
        assertThat(warnings).contains("ALLOWANCE_SKIPPED");
    }

    @Test
    void employeeViewDropsAdjustmentAuthorAndWarnings() throws Exception {
        PayrollAdjustmentDto adj = new PayrollAdjustmentDto();
        adj.setCreatedBy("hr@hdung7903.id.vn");
        adj.setAmount(new BigDecimal("1000000"));
        PayslipDto dto = new PayslipDto();
        dto.setAdjustments(new ArrayList<>(List.of(adj)));
        dto.setWarnings(new ArrayList<>(List.of("NO_TIMEKEEPING")));

        Method m = Class.forName("com.hdung7903.erp.modules.payroll.service.PayrollService")
                .getDeclaredMethod("forEmployee", PayslipDto.class);
        m.setAccessible(true);
        PayslipDto out = (PayslipDto) m.invoke(null, dto);

        assertThat(out.getWarnings()).isEmpty();
        assertThat(out.getAdjustments()).singleElement().satisfies(a -> {
            assertThat(a.getCreatedBy()).isNull();
            assertThat(a.getAmount()).isEqualByComparingTo("1000000");
        });
    }
}
