package com.hdung7903.erp.modules.payroll;

import com.hdung7903.erp.modules.payroll.service.PayrollCalculator;
import com.hdung7903.erp.modules.payroll.service.PayrollCalculator.*;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.List;
import java.util.Set;

import static com.hdung7903.erp.modules.payroll.PayrollCalculatorTest.*;
import static org.assertj.core.api.Assertions.assertThat;

/** Regression tests for defects found in review of the payroll calculator. */
class PayrollCalculatorReviewTest {

    final PayrollCalculator calc = new PayrollCalculator();
    static final WorkHours HOURS = new WorkHours(LocalTime.of(8, 30), LocalTime.of(17, 30),
            LocalTime.of(12, 0), LocalTime.of(13, 0));

    Result run(Rules r, List<ContractTerm> contracts, Set<LocalDate> attended, List<LeaveSpan> leaves) {
        return calc.calculate(r, new EmployeeInput(FEB, contracts, attended, leaves, List.of(), 0));
    }

    /**
     * Paid leave Mon 1 Feb 13:30 -> Wed 3 Feb 17:30 is 2.5 days (afternoon + two full days). The employee
     * works Monday morning. Spreading 2.5 evenly (0.833/day) paid 2.667 of the 3 days; the leave must be
     * attributed to the days and hours it actually covers so the three days are fully paid.
     */
    @Test
    void partialFirstDayOfPaidLeaveDoesNotUnderpayWithTimekeeping() {
        LocalDate mon = LocalDate.of(2027, 2, 1);
        LeaveSpan leave = LeaveSpan.of("ANNUAL", mon.atTime(13, 30), mon.plusDays(2).atTime(17, 30),
                new BigDecimal("2.5"), HOURS);
        Set<LocalDate> att = weekdays(FEB);
        att.remove(mon.plusDays(1));
        att.remove(mon.plusDays(2));
        Result r = run(rules(), List.of(contract(FEB.atDay(1), null, 20_000_000)), att, List.of(leave));
        assertThat(r.paidLeaveDays()).isEqualByComparingTo("2.5");
        assertThat(r.payableDays()).isEqualByComparingTo("20");
        money(r.proratedSalary(), 20_000_000);
    }

    /** Fri 26 Feb afternoon + Mon 1 Mar full day = 1.5 unpaid days; only 0.5 belongs to February. */
    @Test
    void leaveCrossingMonthEndIsSplitByActualHours() {
        LeaveSpan leave = LeaveSpan.of("UNPAID", LocalDateTime.of(2027, 2, 26, 13, 30),
                LocalDateTime.of(2027, 3, 1, 17, 30), new BigDecimal("1.5"), HOURS);
        Result r = run(rules(), List.of(contract(FEB.atDay(1), null, 20_000_000)), weekdays(FEB), List.of(leave));
        assertThat(r.unpaidLeaveDays()).isEqualByComparingTo("0.5");
        money(r.proratedSalary(), 19_500_000);
    }

    /** Without working hours (old callers) the even spread is kept. */
    @Test
    void legacySpanWithoutHoursStillSpreadsEvenly() {
        LeaveSpan leave = new LeaveSpan("UNPAID", LocalDateTime.of(2027, 2, 25, 8, 30),
                LocalDateTime.of(2027, 2, 26, 17, 30), new BigDecimal("2"));
        Result r = run(rules(), List.of(contract(FEB.atDay(1), null, 20_000_000)), weekdays(FEB), List.of(leave));
        assertThat(r.unpaidLeaveDays()).isEqualByComparingTo("2");
    }

    /** A separate probation contract is not a labour contract: no compulsory BHXH/BHYT/BHTN. */
    @Test
    void probationContractIsNotChargedInsurance() {
        ContractTerm probation = new ContractTerm("TV-1", FEB.atDay(1), FEB.atEndOfMonth(), FEB.atDay(1),
                bd(17_000_000), null, List.of(), "PROBATION");
        Result r = run(rules(), List.of(probation), weekdays(FEB), List.of());
        money(r.insuranceTotal(), 0);
        money(r.insuranceSalary(), 0);
        assertThat(r.warnings()).containsExactly("NO_INSURANCE_PROBATION");
    }

    /** Probation ends mid-month and the labour contract in force at month end is insured. */
    @Test
    void labourContractAfterProbationInTheSameMonthIsInsured() {
        ContractTerm probation = new ContractTerm("TV-1", LocalDate.of(2027, 1, 1), LocalDate.of(2027, 2, 14),
                LocalDate.of(2027, 1, 1), bd(17_000_000), null, List.of(), "probation");
        ContractTerm labour = new ContractTerm("HD-2", LocalDate.of(2027, 2, 15), null, LocalDate.of(2027, 2, 15),
                bd(20_000_000), null, List.of(), "FIXED_TERM");
        Result r = run(rules(), List.of(probation, labour), weekdays(FEB), List.of());
        money(r.insuranceTotal(), 2_100_000);
        assertThat(r.warnings()).isEmpty();
    }

    /** Required timekeeping with no record at all used to give a silent 0 payslip. */
    @Test
    void missingTimekeepingIsFlagged() {
        Result r = run(rules(), List.of(contract(FEB.atDay(1), null, 20_000_000)), Set.of(), List.of());
        money(r.proratedSalary(), 0);
        assertThat(r.warnings()).contains("NO_TIMEKEEPING");
    }

    /** No flag when timekeeping is off, when there is one punch, or when leave covers every day. */
    @Test
    void noTimekeepingFlagOnlyWhenPunchesWereExpected() {
        ContractTerm c = contract(FEB.atDay(1), null, 20_000_000);
        assertThat(run(rules(StandardDaysMode.WEEKDAYS, false), List.of(c), Set.of(), List.of()).warnings())
                .doesNotContain("NO_TIMEKEEPING");
        assertThat(run(rules(), List.of(c), Set.of(FEB.atDay(3)), List.of()).warnings())
                .doesNotContain("NO_TIMEKEEPING");
        LeaveSpan month = new LeaveSpan("ANNUAL", FEB.atDay(1).atTime(8, 30), FEB.atEndOfMonth().atTime(17, 30),
                new BigDecimal("20"));
        assertThat(run(rules(), List.of(c), Set.of(), List.of(month)).warnings()).doesNotContain("NO_TIMEKEEPING");
    }
}
