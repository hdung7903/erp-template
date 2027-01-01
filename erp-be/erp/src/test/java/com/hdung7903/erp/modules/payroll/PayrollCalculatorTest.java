package com.hdung7903.erp.modules.payroll;

import com.hdung7903.erp.modules.payroll.service.PayrollCalculator;
import com.hdung7903.erp.modules.payroll.service.PayrollCalculator.*;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.YearMonth;
import java.util.*;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * February 2027 starts on a Monday and has exactly 4 weeks: 20 weekdays, 24 Monday-to-Saturday days.
 * March 2027 has 23 weekdays. Numbers are chosen so each expectation can be checked by hand.
 */
class PayrollCalculatorTest {

    static final YearMonth FEB = YearMonth.of(2027, 2);
    static final YearMonth MAR = YearMonth.of(2027, 3);
    final PayrollCalculator calc = new PayrollCalculator();

    static List<TaxBracket> brackets() {
        return List.of(
                new TaxBracket(bd(5_000_000), new BigDecimal("0.05")),
                new TaxBracket(bd(10_000_000), new BigDecimal("0.10")),
                new TaxBracket(bd(18_000_000), new BigDecimal("0.15")),
                new TaxBracket(bd(32_000_000), new BigDecimal("0.20")),
                new TaxBracket(bd(52_000_000), new BigDecimal("0.25")),
                new TaxBracket(bd(80_000_000), new BigDecimal("0.30")),
                new TaxBracket(null, new BigDecimal("0.35")));
    }

    static Rules rules() {
        return rules(StandardDaysMode.WEEKDAYS, true);
    }

    static Rules rules(StandardDaysMode mode, boolean timekeeping) {
        return new Rules(mode, new BigDecimal("22"), timekeeping, Set.of("UNPAID", "SICK", "MATERNITY"),
                new BigDecimal("0.08"), new BigDecimal("0.015"), new BigDecimal("0.01"),
                bd(46_800_000), bd(99_200_000), new BigDecimal("14"),
                bd(11_000_000), bd(4_400_000), brackets());
    }

    static BigDecimal bd(long v) {
        return BigDecimal.valueOf(v);
    }

    static ContractTerm contract(LocalDate start, LocalDate end, long salary) {
        return new ContractTerm("HD-1", start, end, start, bd(salary), null, List.of());
    }

    static Set<LocalDate> weekdays(YearMonth ym) {
        Set<LocalDate> out = new HashSet<>();
        for (LocalDate d = ym.atDay(1); !d.isAfter(ym.atEndOfMonth()); d = d.plusDays(1)) {
            if (d.getDayOfWeek().getValue() <= 5) out.add(d);
        }
        return out;
    }

    Result run(Rules r, YearMonth ym, List<ContractTerm> contracts, Set<LocalDate> attended,
               List<LeaveSpan> leaves, List<Adjustment> adj, int dependents) {
        return calc.calculate(r, new EmployeeInput(ym, contracts, attended, leaves, adj, dependents));
    }

    Result full(long salary) {
        return run(rules(), FEB, List.of(contract(FEB.atDay(1), null, salary)), weekdays(FEB), List.of(), List.of(), 0);
    }

    static void money(BigDecimal actual, long expected) {
        assertThat(actual).isEqualByComparingTo(bd(expected));
    }

    @Test
    void fullMonthWorkedOneTwentyMillionSalary() {
        Result r = full(20_000_000);
        assertThat(r.standardDays()).isEqualByComparingTo("20");
        assertThat(r.payableDays()).isEqualByComparingTo("20");
        money(r.proratedSalary(), 20_000_000);
        money(r.socialInsurance(), 1_600_000);
        money(r.healthInsurance(), 300_000);
        money(r.unemploymentInsurance(), 200_000);
        money(r.insuranceTotal(), 2_100_000);
        money(r.familyDeduction(), 11_000_000);
        // 20M - 2.1M - 11M = 6.9M -> 5M x 5% + 1.9M x 10%
        money(r.assessableIncome(), 6_900_000);
        money(r.personalIncomeTax(), 440_000);
        money(r.netPay(), 17_460_000);
        assertThat(r.taxSlices()).hasSize(2);
        assertThat(r.warnings()).isEmpty();
        assertThat(r.segments()).hasSize(1);
    }

    @Test
    void noContractInMonthGivesNoPayslip() {
        assertThat(run(rules(), FEB, List.of(contract(LocalDate.of(2027, 3, 1), null, 1)), Set.of(), List.of(), List.of(), 0)).isNull();
        assertThat(run(rules(), FEB, List.of(contract(LocalDate.of(2026, 1, 1), LocalDate.of(2027, 1, 31), 1)), Set.of(), List.of(), List.of(), 0)).isNull();
        assertThat(run(rules(), FEB, List.of(), Set.of(), List.of(), List.of(), 0)).isNull();
    }

    @Nested
    class Proration {
        @Test
        void missingAttendanceIsNotPaid() {
            Set<LocalDate> att = weekdays(FEB);
            att.remove(LocalDate.of(2027, 2, 3));
            att.remove(LocalDate.of(2027, 2, 4));
            Result r = run(rules(), FEB, List.of(contract(FEB.atDay(1), null, 20_000_000)), att, List.of(), List.of(), 0);
            assertThat(r.workedDays()).isEqualByComparingTo("18");
            money(r.proratedSalary(), 18_000_000);
        }

        @Test
        void midMonthStartIsProratedAndStillInsuredBelowThreshold() {
            // Starts Monday 15 Feb: 10 of 20 working days.
            Result r = run(rules(), FEB, List.of(contract(LocalDate.of(2027, 2, 15), null, 20_000_000)),
                    weekdays(FEB), List.of(), List.of(), 0);
            assertThat(r.payableDays()).isEqualByComparingTo("10");
            money(r.proratedSalary(), 10_000_000);
            money(r.baseSalary(), 20_000_000);
            money(r.insuranceTotal(), 2_100_000); // 10 non-paid days < 14
        }

        @Test
        void lateStartWithFourteenOrMoreNonPaidDaysSkipsInsurance() {
            // Starts Monday 22 Feb: 5 paid days, 15 non-paid.
            Result r = run(rules(), FEB, List.of(contract(LocalDate.of(2027, 2, 22), null, 20_000_000)),
                    weekdays(FEB), List.of(), List.of(), 0);
            money(r.proratedSalary(), 5_000_000);
            money(r.insuranceTotal(), 0);
            money(r.insuranceSalary(), 0);
            assertThat(r.warnings()).contains("NO_INSURANCE_UNPAID_DAYS");
        }

        @Test
        void thresholdZeroAlwaysCharges() {
            Rules base = rules();
            Rules r0 = new Rules(base.mode(), base.fixedStandardDays(), true, base.unpaidLeaveTypes(),
                    base.socialInsuranceRate(), base.healthInsuranceRate(), base.unemploymentInsuranceRate(),
                    base.socialInsuranceCap(), base.unemploymentInsuranceCap(), BigDecimal.ZERO,
                    base.personalDeduction(), base.dependentDeduction(), base.brackets());
            Result r = run(r0, FEB, List.of(contract(LocalDate.of(2027, 2, 26), null, 20_000_000)),
                    weekdays(FEB), List.of(), List.of(), 0);
            money(r.insuranceTotal(), 2_100_000);
        }

        @Test
        void midMonthEnd() {
            // Ends Friday 12 Feb: 10 days.
            Result r = run(rules(), FEB, List.of(contract(LocalDate.of(2026, 6, 1), LocalDate.of(2027, 2, 12), 30_000_000)),
                    weekdays(FEB), List.of(), List.of(), 0);
            money(r.proratedSalary(), 15_000_000);
            money(r.baseSalary(), 30_000_000);
        }

        @Test
        void salaryChangeByNewContractEffectiveDate() {
            ContractTerm old = new ContractTerm("HD-OLD", LocalDate.of(2026, 1, 1), null, LocalDate.of(2026, 1, 1), bd(20_000_000), null, List.of());
            ContractTerm raise = new ContractTerm("HD-NEW", LocalDate.of(2027, 2, 15), null, LocalDate.of(2027, 2, 15), bd(30_000_000), null, List.of());
            Result r = run(rules(), FEB, List.of(old, raise), weekdays(FEB), List.of(), List.of(), 0);
            // 10 days at 20M/20 + 10 days at 30M/20
            money(r.proratedSalary(), 25_000_000);
            money(r.baseSalary(), 30_000_000);
            assertThat(r.contractCode()).isEqualTo("HD-NEW");
            assertThat(r.segments()).hasSize(2);
            money(r.segments().get(0).amount(), 10_000_000);
            assertThat(r.segments().get(0).to()).isEqualTo(LocalDate.of(2027, 2, 12));
            money(r.segments().get(1).amount(), 15_000_000);
        }

        @Test
        void salaryEffectiveDateLaterThanContractStartKeepsOlderSalaryUntilThen() {
            ContractTerm old = new ContractTerm("HD-OLD", LocalDate.of(2026, 1, 1), null, LocalDate.of(2026, 1, 1), bd(20_000_000), null, List.of());
            ContractTerm signedEarly = new ContractTerm("HD-NEW", LocalDate.of(2027, 2, 1), null, LocalDate.of(2027, 2, 22), bd(40_000_000), null, List.of());
            Result r = run(rules(), FEB, List.of(old, signedEarly), weekdays(FEB), List.of(), List.of(), 0);
            // Before 22 Feb the old salary (effective earlier) still applies: 15 x 1M + 5 x 2M.
            money(r.proratedSalary(), 25_000_000);
        }

        @Test
        void salaryChangeByAmendment() {
            ContractTerm c = new ContractTerm("HD-1", LocalDate.of(2026, 1, 1), null, LocalDate.of(2026, 1, 1), bd(20_000_000),
                    "{\"meal\": 730000}", List.of(
                    new SalaryChange(LocalDate.of(2027, 2, 15), bd(30_000_000), null),
                    new SalaryChange(LocalDate.of(2027, 4, 1), bd(99_000_000), null)));
            Result r = run(rules(), FEB, List.of(c), weekdays(FEB), List.of(), List.of(), 0);
            money(r.proratedSalary(), 25_000_000);
            money(r.baseSalary(), 30_000_000);
            money(r.allowanceTotal(), 730_000); // amendment without allowances keeps the contract's
        }

        @Test
        void proratedSalaryRoundsHalfUpToWholeDong() {
            Set<LocalDate> oneDay = Set.of(LocalDate.of(2027, 2, 1));
            // 10,000,010 / 20 = 500,000.5 -> 500,001
            Result r = run(rules(), FEB, List.of(contract(FEB.atDay(1), null, 10_000_010)), oneDay, List.of(), List.of(), 0);
            money(r.proratedSalary(), 500_001);
            // 10,000,008 / 20 = 500,000.4 -> 500,000
            Result r2 = run(rules(), FEB, List.of(contract(FEB.atDay(1), null, 10_000_008)), oneDay, List.of(), List.of(), 0);
            money(r2.proratedSalary(), 500_000);
        }

        @Test
        void fixedStandardDaysNeverPaysMoreThanFullSalary() {
            Rules fixed = rules(StandardDaysMode.FIXED, true);
            Result all = run(fixed, MAR, List.of(contract(MAR.atDay(1), null, 22_000_000)), weekdays(MAR), List.of(), List.of(), 0);
            assertThat(all.standardDays()).isEqualByComparingTo("22");
            assertThat(all.payableDays()).isEqualByComparingTo("23");
            money(all.proratedSalary(), 22_000_000);

            Set<LocalDate> twenty = new TreeSet<>(weekdays(MAR));
            Iterator<LocalDate> it = twenty.iterator();
            for (int i = 0; i < 3; i++) { it.next(); it.remove(); }
            Result part = run(fixed, MAR, List.of(contract(MAR.atDay(1), null, 22_000_000)), twenty, List.of(), List.of(), 0);
            money(part.proratedSalary(), 20_000_000);
        }

        @Test
        void mondayToSaturdayMode() {
            Rules r = rules(StandardDaysMode.MON_TO_SAT, false);
            assertThat(PayrollCalculator.standardDays(r, FEB)).isEqualByComparingTo("24");
            Result res = run(r, FEB, List.of(contract(FEB.atDay(1), null, 24_000_000)), Set.of(), List.of(), List.of(), 0);
            money(res.proratedSalary(), 24_000_000);
        }

        @Test
        void withoutTimekeepingEveryCoveredWorkingDayCounts() {
            Result r = run(rules(StandardDaysMode.WEEKDAYS, false), FEB, List.of(contract(FEB.atDay(1), null, 20_000_000)),
                    Set.of(), List.of(), List.of(), 0);
            money(r.proratedSalary(), 20_000_000);
        }
    }

    @Nested
    class Leave {
        LeaveSpan day(String type, int dom, String total) {
            LocalDate d = LocalDate.of(2027, 2, dom);
            return new LeaveSpan(type, d.atTime(8, 30), d.atTime(17, 30), new BigDecimal(total));
        }

        @Test
        void unpaidLeaveIsDeducted() {
            Set<LocalDate> att = weekdays(FEB);
            att.remove(LocalDate.of(2027, 2, 10));
            Result r = run(rules(), FEB, List.of(contract(FEB.atDay(1), null, 20_000_000)), att,
                    List.of(day("UNPAID", 10, "1")), List.of(), 0);
            assertThat(r.unpaidLeaveDays()).isEqualByComparingTo("1");
            assertThat(r.payableDays()).isEqualByComparingTo("19");
            money(r.proratedSalary(), 19_000_000);
        }

        @Test
        void unpaidLeaveWinsOverAPunchOnTheSameDay() {
            Result r = run(rules(), FEB, List.of(contract(FEB.atDay(1), null, 20_000_000)), weekdays(FEB),
                    List.of(day("unpaid", 10, "1")), List.of(), 0);
            money(r.proratedSalary(), 19_000_000);
        }

        @Test
        void sickLeaveIsUnpaidByDefaultConfig() {
            Set<LocalDate> att = weekdays(FEB);
            att.remove(LocalDate.of(2027, 2, 10));
            Result r = run(rules(), FEB, List.of(contract(FEB.atDay(1), null, 20_000_000)), att,
                    List.of(day("SICK", 10, "1")), List.of(), 0);
            money(r.proratedSalary(), 19_000_000);
        }

        @Test
        void paidLeaveCountsWithoutAttendance() {
            Set<LocalDate> att = weekdays(FEB);
            att.remove(LocalDate.of(2027, 2, 10));
            Result r = run(rules(), FEB, List.of(contract(FEB.atDay(1), null, 20_000_000)), att,
                    List.of(day("ANNUAL", 10, "1")), List.of(), 0);
            assertThat(r.paidLeaveDays()).isEqualByComparingTo("1");
            assertThat(r.workedDays()).isEqualByComparingTo("19");
            money(r.proratedSalary(), 20_000_000);
        }

        @Test
        void halfDayUnpaidWithAttendancePaysHalf() {
            LocalDate d = LocalDate.of(2027, 2, 10);
            LeaveSpan half = new LeaveSpan("UNPAID", d.atTime(13, 30), d.atTime(17, 30), new BigDecimal("0.5"));
            Result r = run(rules(), FEB, List.of(contract(FEB.atDay(1), null, 20_000_000)), weekdays(FEB),
                    List.of(half), List.of(), 0);
            assertThat(r.payableDays()).isEqualByComparingTo("19.5");
            money(r.proratedSalary(), 19_500_000);
        }

        @Test
        void multiDayLeaveIsSpreadOverWeekdaysAndAcrossMonths() {
            // Thu 25 Feb -> Wed 3 Mar: 5 weekdays, 5 days total; 2 fall in February.
            LeaveSpan span = new LeaveSpan("UNPAID", LocalDateTime.of(2027, 2, 25, 8, 30),
                    LocalDateTime.of(2027, 3, 3, 17, 30), new BigDecimal("5"));
            Set<LocalDate> att = weekdays(FEB);
            att.remove(LocalDate.of(2027, 2, 25));
            att.remove(LocalDate.of(2027, 2, 26));
            Result r = run(rules(), FEB, List.of(contract(FEB.atDay(1), null, 20_000_000)), att, List.of(span), List.of(), 0);
            assertThat(r.unpaidLeaveDays()).isEqualByComparingTo("2");
            money(r.proratedSalary(), 18_000_000);
        }
    }

    @Nested
    class Insurance {
        @Test
        void socialAndHealthCappedAtTwentyTimesBaseSalary() {
            Result r = full(60_000_000);
            money(r.socialInsurance(), 3_744_000); // 46.8M x 8%
            money(r.healthInsurance(), 702_000);   // 46.8M x 1.5%
            money(r.unemploymentInsurance(), 600_000); // 60M below the 99.2M cap
        }

        @Test
        void unemploymentCappedSeparately() {
            Result r = full(120_000_000);
            money(r.unemploymentInsurance(), 992_000); // 99.2M x 1%
            money(r.socialInsurance(), 3_744_000);
        }

        @Test
        void exactlyAtCapAndOneDongAbove() {
            money(full(46_800_000).socialInsurance(), 3_744_000);
            money(full(46_800_001).socialInsurance(), 3_744_000);
        }

        @Test
        void insuranceRoundsHalfUp() {
            // 10,000,100 x 1.5% = 150,001.5 -> 150,002 ; x 8% = 800,008 ; x 1% = 100,001
            Result r = full(10_000_100);
            money(r.healthInsurance(), 150_002);
            money(r.socialInsurance(), 800_008);
            money(r.unemploymentInsurance(), 100_001);
            // 10,000,030 x 1.5% = 150,000.45 -> 150,000
            money(full(10_000_030).healthInsurance(), 150_000);
        }

        @Test
        void zeroCapMeansUncapped() {
            Rules base = rules();
            Rules noCap = new Rules(base.mode(), base.fixedStandardDays(), true, base.unpaidLeaveTypes(),
                    base.socialInsuranceRate(), base.healthInsuranceRate(), base.unemploymentInsuranceRate(),
                    BigDecimal.ZERO, BigDecimal.ZERO, base.insuranceUnpaidDaysThreshold(),
                    base.personalDeduction(), base.dependentDeduction(), base.brackets());
            Result r = run(noCap, FEB, List.of(contract(FEB.atDay(1), null, 100_000_000)), weekdays(FEB), List.of(), List.of(), 0);
            money(r.socialInsurance(), 8_000_000);
        }
    }

    @Nested
    class Tax {
        @ParameterizedTest(name = "assessable {0} -> PIT {1}")
        @CsvSource({
                "0, 0",
                "-5, 0",
                "1, 0",                  // 0.05 -> 0
                "10, 1",                 // 0.5 -> 1 (HALF_UP)
                "5000000, 250000",       // top of bracket 1
                "5000001, 250000",       // 250,000.1
                "5000005, 250001",       // 250,000.5 -> HALF_UP
                "10000000, 750000",      // top of bracket 2
                "10000001, 750000",
                "18000000, 1950000",     // top of bracket 3
                "18000001, 1950000",
                "32000000, 4750000",     // top of bracket 4
                "32000001, 4750000",
                "52000000, 9750000",     // top of bracket 5
                "52000001, 9750000",
                "80000000, 18150000",    // top of bracket 6
                "80000001, 18150000",    // 18,150,000.35
                "100000000, 25150000"    // bracket 7: 80M x 30% - 5.85M + 20M x 35%
        })
        void progressiveScheduleAtEveryBoundary(long assessable, long expected) {
            money(PayrollCalculator.progressiveTax(brackets(), bd(assessable), null), expected);
        }

        @Test
        void quickFormulaAgreesAcrossBrackets() {
            long[][] quick = {{7_000_000, 10, 250_000}, {15_000_000, 15, 750_000}, {25_000_000, 20, 1_650_000},
                    {40_000_000, 25, 3_250_000}, {60_000_000, 30, 5_850_000}, {90_000_000, 35, 9_850_000}};
            for (long[] q : quick) {
                BigDecimal expected = bd(q[0]).multiply(bd(q[1])).divide(bd(100)).subtract(bd(q[2]));
                assertThat(PayrollCalculator.progressiveTax(brackets(), bd(q[0]), null)).isEqualByComparingTo(expected);
            }
        }

        @Test
        void slicesAddUpAndLastBracketIsOpenEnded() {
            List<TaxSlice> slices = new ArrayList<>();
            PayrollCalculator.progressiveTax(brackets(), bd(90_000_000), slices);
            assertThat(slices).hasSize(7);
            assertThat(slices.get(6).to()).isNull();
            money(slices.get(6).taxableAmount(), 10_000_000);
            assertThat(slices.stream().map(TaxSlice::tax).reduce(BigDecimal.ZERO, BigDecimal::add))
                    .isEqualByComparingTo("21650000");
        }

        @Test
        void dependentsReduceTax() {
            Result none = run(rules(), FEB, List.of(contract(FEB.atDay(1), null, 40_000_000)), weekdays(FEB), List.of(), List.of(), 0);
            Result two = run(rules(), FEB, List.of(contract(FEB.atDay(1), null, 40_000_000)), weekdays(FEB), List.of(), List.of(), 2);
            money(two.familyDeduction(), 19_800_000);
            // insurance 3.2M + 0.6M + 0.4M = 4.2M ; assessable 40 - 4.2 - 19.8 = 16M
            money(two.assessableIncome(), 16_000_000);
            money(two.personalIncomeTax(), 1_650_000);
            assertThat(none.personalIncomeTax()).isGreaterThan(two.personalIncomeTax());
        }

        @Test
        void incomeBelowDeductionsPaysNoTax() {
            Result r = full(12_000_000);
            money(r.assessableIncome(), 0);
            money(r.personalIncomeTax(), 0);
            assertThat(r.taxSlices()).isEmpty();
        }
    }

    @Nested
    class AllowancesAndAdjustments {
        @Test
        void allowancesAreProratedAndTaxable() {
            ContractTerm c = new ContractTerm("HD", LocalDate.of(2027, 2, 15), null, LocalDate.of(2027, 2, 15), bd(20_000_000),
                    "{\"mealAllowance\": 730000, \"phone\": \"500,000\"}", List.of());
            Result r = run(rules(), FEB, List.of(c), weekdays(FEB), List.of(), List.of(), 0);
            assertThat(r.allowances()).extracting(Line::name).containsExactly("mealAllowance", "phone");
            money(r.allowances().get(0).amount(), 365_000);
            money(r.allowanceTotal(), 615_000);
            money(r.grossIncome(), 10_615_000);
            money(r.taxableIncome(), 10_615_000);
        }

        @Test
        void bonusIsTaxedDeductionOnlyReducesNet() {
            Result base = full(20_000_000);
            Result withBonus = run(rules(), FEB, List.of(contract(FEB.atDay(1), null, 20_000_000)), weekdays(FEB),
                    List.of(), List.of(new Adjustment("BONUS", bd(1_000_000)), new Adjustment("DEDUCTION", bd(500_000)),
                            new Adjustment("BONUS", bd(-3)), new Adjustment("OTHER", bd(7))), 0);
            money(withBonus.bonusTotal(), 1_000_000);
            money(withBonus.deductionTotal(), 500_000);
            money(withBonus.grossIncome(), 21_000_000);
            money(withBonus.personalIncomeTax(), 540_000); // 7.9M assessable
            money(withBonus.netPay(), 21_000_000 - 2_100_000 - 540_000 - 500_000);
            assertThat(withBonus.personalIncomeTax()).isGreaterThan(base.personalIncomeTax());
        }

        @Test
        void negativeNetIsFlagged() {
            Result r = run(rules(), FEB, List.of(contract(FEB.atDay(1), null, 20_000_000)), weekdays(FEB), List.of(),
                    List.of(new Adjustment("DEDUCTION", bd(50_000_000))), 0);
            assertThat(r.netPay().signum()).isNegative();
            assertThat(r.warnings()).contains("NEGATIVE_NET_PAY");
        }

        @Test
        void parsesEveryAcceptedShapeDefensively() {
            List<String> w = new ArrayList<>();
            assertThat(PayrollCalculator.parseAllowances(null, w)).isEmpty();
            assertThat(PayrollCalculator.parseAllowances("  ", w)).isEmpty();
            assertThat(PayrollCalculator.parseAllowances("null", w)).isEmpty();
            assertThat(w).isEmpty();

            assertThat(PayrollCalculator.parseAllowances("[{\"name\":\"meal\",\"amount\":730000},{\"amount\":\"100\"},5]", w))
                    .extracting(Line::name).containsExactly("meal", "allowance");
            assertThat(w).containsExactly("ALLOWANCE_SKIPPED");

            w.clear();
            assertThat(PayrollCalculator.parseAllowances("1500000", w)).singleElement()
                    .satisfies(l -> assertThat(l.amount()).isEqualByComparingTo("1500000"));
            assertThat(PayrollCalculator.parseAllowances("{not json", w)).isEmpty();
            assertThat(w).contains("ALLOWANCES_UNREADABLE");

            w.clear();
            assertThat(PayrollCalculator.parseAllowances("{\"a\": -5, \"b\": \"abc\", \"c\": {\"x\":1}, \"d\": 0, \"e\": 10}", w))
                    .extracting(Line::name).containsExactly("e");
            assertThat(w).containsExactly("ALLOWANCE_SKIPPED");

            w.clear();
            assertThat(PayrollCalculator.parseAllowances("true", w)).isEmpty();
            assertThat(w).containsExactly("ALLOWANCES_UNREADABLE");
        }

        @Test
        void unreadableAllowancesDoNotFailTheRun() {
            ContractTerm c = new ContractTerm("HD", FEB.atDay(1), null, FEB.atDay(1), bd(20_000_000), "{oops", List.of());
            Result r = run(rules(), FEB, List.of(c), weekdays(FEB), List.of(), List.of(), 0);
            money(r.allowanceTotal(), 0);
            assertThat(r.warnings()).contains("ALLOWANCES_UNREADABLE");
        }
    }
}
