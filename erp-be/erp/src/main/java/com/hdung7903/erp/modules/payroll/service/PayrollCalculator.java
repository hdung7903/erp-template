package com.hdung7903.erp.modules.payroll.service;

import org.springframework.stereotype.Component;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.YearMonth;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;

/**
 * Pure payroll arithmetic for one employee and one month. No database or Spring state, so every rule
 * can be unit tested in isolation.
 *
 * <p>Rounding policy: money is VND with no minor unit. Intermediate values (daily rates, per-day
 * amounts) keep {@link #SCALE} decimals; every amount printed on a payslip is rounded to whole VND with
 * {@link RoundingMode#HALF_UP} once, at the line it belongs to (prorated salary, each allowance, each
 * insurance line, PIT). Totals are sums of already-rounded lines so the payslip always adds up.
 *
 * <p>Simplifications (documented, HR must confirm they fit the company): the insurance salary is the
 * contractual basic salary (allowances excluded); public holidays are not known to the system and
 * count as ordinary working days; probation and short-term contracts use the same progressive PIT as
 * labour contracts of 3+ months (no 10% flat withholding).
 */
@Component
public class PayrollCalculator {

    static final int SCALE = 6;
    private static final BigDecimal ONE = BigDecimal.ONE;
    private static final JsonMapper JSON = JsonMapper.builder().build();

    public enum StandardDaysMode { WEEKDAYS, MON_TO_SAT, FIXED }

    public record TaxBracket(BigDecimal upperBound, BigDecimal rate) {
    }

    public record Rules(StandardDaysMode mode, BigDecimal fixedStandardDays, boolean requireTimekeeping,
                        Set<String> unpaidLeaveTypes,
                        BigDecimal socialInsuranceRate, BigDecimal healthInsuranceRate, BigDecimal unemploymentInsuranceRate,
                        BigDecimal socialInsuranceCap, BigDecimal unemploymentInsuranceCap,
                        BigDecimal insuranceUnpaidDaysThreshold,
                        BigDecimal personalDeduction, BigDecimal dependentDeduction,
                        List<TaxBracket> brackets) {
    }

    /** A salary change inside a contract (contract amendment). {@code allowancesJson} null = keep the contract's. */
    public record SalaryChange(LocalDate effectiveDate, BigDecimal basicSalary, String allowancesJson) {
    }

    /** {@code contractType} PROBATION marks a separate probation contract (no compulsory insurance). */
    public record ContractTerm(String contractCode, LocalDate startDate, LocalDate endDate, LocalDate salaryEffectiveDate,
                               BigDecimal basicSalary, String allowancesJson, List<SalaryChange> changes,
                               String contractType) {
        public ContractTerm(String contractCode, LocalDate startDate, LocalDate endDate, LocalDate salaryEffectiveDate,
                            BigDecimal basicSalary, String allowancesJson, List<SalaryChange> changes) {
            this(contractCode, startDate, endDate, salaryEffectiveDate, basicSalary, allowancesJson, changes, null);
        }

        boolean probation() {
            return contractType != null && "PROBATION".equalsIgnoreCase(contractType.trim());
        }
    }

    /** Company office hours, used to attribute a leave request to the days (and half days) it covers. */
    public record WorkHours(LocalTime start, LocalTime end, LocalTime lunchStart, LocalTime lunchEnd) {
    }

    /**
     * An approved leave request. {@code dayWeights} (optional) holds the office minutes the request
     * covers on each Monday-to-Friday day; the stored {@code totalDays} is distributed in proportion to
     * them. Without weights the total is spread evenly over the weekdays spanned.
     */
    public record LeaveSpan(String leaveType, LocalDateTime start, LocalDateTime end, BigDecimal totalDays,
                            Map<LocalDate, BigDecimal> dayWeights) {
        public LeaveSpan(String leaveType, LocalDateTime start, LocalDateTime end, BigDecimal totalDays) {
            this(leaveType, start, end, totalDays, null);
        }

        /** Builds a span whose days are weighted by the office hours they cover (same rule as the leave module). */
        public static LeaveSpan of(String leaveType, LocalDateTime start, LocalDateTime end, BigDecimal totalDays,
                                   WorkHours hours) {
            return new LeaveSpan(leaveType, start, end, totalDays, officeMinutesByDay(start, end, hours));
        }
    }

    public record Adjustment(String type, BigDecimal amount) {
    }

    public record EmployeeInput(YearMonth month, List<ContractTerm> contracts, Set<LocalDate> attendedDays,
                                List<LeaveSpan> leaves, List<Adjustment> adjustments, int dependents) {
    }

    public record Line(String name, BigDecimal amount) {
    }

    public record Segment(LocalDate from, LocalDate to, String contractCode, BigDecimal basicSalary,
                          BigDecimal payableDays, BigDecimal amount) {
    }

    public record TaxSlice(BigDecimal from, BigDecimal to, BigDecimal rate, BigDecimal taxableAmount, BigDecimal tax) {
    }

    public record Result(String contractCode, BigDecimal baseSalary, BigDecimal standardDays, BigDecimal workedDays,
                         BigDecimal paidLeaveDays, BigDecimal unpaidLeaveDays, BigDecimal payableDays,
                         BigDecimal proratedSalary, BigDecimal allowanceTotal, BigDecimal bonusTotal,
                         BigDecimal deductionTotal, BigDecimal grossIncome, BigDecimal insuranceSalary,
                         BigDecimal socialInsurance, BigDecimal healthInsurance, BigDecimal unemploymentInsurance,
                         int dependents, BigDecimal familyDeduction, BigDecimal taxableIncome,
                         BigDecimal assessableIncome, BigDecimal personalIncomeTax, BigDecimal netPay,
                         List<Line> allowances, List<Segment> segments, List<TaxSlice> taxSlices, List<String> warnings) {

        public BigDecimal insuranceTotal() {
            return socialInsurance.add(healthInsurance).add(unemploymentInsurance);
        }
    }

    /** @return the payslip figures, or {@code null} when no contract overlaps the month. */
    public Result calculate(Rules rules, EmployeeInput in) {
        YearMonth ym = in.month();
        LocalDate first = ym.atDay(1);
        LocalDate last = ym.atEndOfMonth();
        List<ContractTerm> contracts = in.contracts().stream()
                .filter(c -> c.startDate() != null && !c.startDate().isAfter(last)
                        && (c.endDate() == null || !c.endDate().isBefore(first)))
                .toList();
        if (contracts.isEmpty()) {
            return null;
        }
        List<String> warnings = new ArrayList<>();
        BigDecimal standardDays = standardDays(rules, ym);

        // Per-day pass over the working days of the month.
        BigDecimal worked = BigDecimal.ZERO, paidLeave = BigDecimal.ZERO, unpaidLeave = BigDecimal.ZERO;
        Map<String, BigDecimal> allowanceRaw = new LinkedHashMap<>();
        List<DayPay> days = new ArrayList<>();
        int expectedPunches = 0, punches = 0;
        for (LocalDate d = first; !d.isAfter(last); d = d.plusDays(1)) {
            if (!isWorkingDay(rules.mode(), d)) continue;
            ContractTerm term = termOn(contracts, d);
            if (term == null) continue;
            BigDecimal[] leave = leaveOn(rules, in.leaves(), d);
            BigDecimal unpaidD = leave[1].min(ONE);
            BigDecimal paidD = leave[0].min(ONE.subtract(unpaidD));
            boolean attended = !rules.requireTimekeeping() || in.attendedDays().contains(d);
            if (unpaidD.add(paidD).compareTo(ONE) < 0) {
                expectedPunches++;
                if (in.attendedDays().contains(d)) punches++;
            }
            BigDecimal workedD = attended ? ONE.subtract(unpaidD).subtract(paidD).max(BigDecimal.ZERO) : BigDecimal.ZERO;
            BigDecimal payableD = workedD.add(paidD);
            worked = worked.add(workedD);
            paidLeave = paidLeave.add(paidD);
            unpaidLeave = unpaidLeave.add(unpaidD);
            days.add(new DayPay(d, term, salaryOn(term, d), allowancesOn(term, d, warnings), payableD));
        }
        BigDecimal payable = worked.add(paidLeave);
        // Timekeeping is required but the employee has no punch at all on the days they were expected to
        // work: almost always missing data (not imported yet, forgot the app), so HR must see it.
        if (rules.requireTimekeeping() && expectedPunches > 0 && punches == 0) warnings.add("NO_TIMEKEEPING");

        // FIXED mode can have more working days than the fixed standard: never pay more than 100%, so the
        // divisor becomes the payable days when they exceed the standard.
        BigDecimal divisor = standardDays.max(payable);

        BigDecimal salaryExact = BigDecimal.ZERO;
        List<Segment> segments = new ArrayList<>();
        SegmentBuilder seg = null;
        for (DayPay dp : days) {
            BigDecimal amount = dp.salary.multiply(dp.payable).divide(divisor, SCALE, RoundingMode.HALF_UP);
            salaryExact = salaryExact.add(amount);
            for (Line a : dp.allowances) {
                BigDecimal part = a.amount().multiply(dp.payable).divide(divisor, SCALE, RoundingMode.HALF_UP);
                allowanceRaw.merge(a.name(), part, BigDecimal::add);
            }
            if (seg == null || !seg.matches(dp)) {
                if (seg != null) segments.add(seg.build());
                seg = new SegmentBuilder(dp);
            }
            seg.add(dp, amount);
        }
        if (seg != null) segments.add(seg.build());

        BigDecimal proratedSalary = money(salaryExact);
        List<Line> allowanceLines = new ArrayList<>();
        BigDecimal allowanceTotal = BigDecimal.ZERO;
        for (Map.Entry<String, BigDecimal> e : allowanceRaw.entrySet()) {
            BigDecimal v = money(e.getValue());
            allowanceLines.add(new Line(e.getKey(), v));
            allowanceTotal = allowanceTotal.add(v);
        }

        BigDecimal bonus = BigDecimal.ZERO, deduction = BigDecimal.ZERO;
        for (Adjustment a : in.adjustments()) {
            if (a.amount() == null || a.amount().signum() <= 0) continue;
            if ("BONUS".equals(a.type())) bonus = bonus.add(money(a.amount()));
            else if ("DEDUCTION".equals(a.type())) deduction = deduction.add(money(a.amount()));
        }

        // Reference salary: the one in force on the last covered day of the month.
        ContractTerm lastTerm = contracts.stream().max(Comparator.comparing(ContractTerm::startDate)).orElseThrow();
        LocalDate refDay = lastTerm.endDate() != null && lastTerm.endDate().isBefore(last) ? lastTerm.endDate() : last;
        ContractTerm refTerm = termOn(contracts, refDay);
        if (refTerm == null) refTerm = lastTerm;
        BigDecimal baseSalary = money(salaryOn(refTerm, refDay));

        // Compulsory insurance (employee share). Skipped when the employee has too many non-paid working days,
        // and for a separate probation contract: it is not a labour contract, so BHXH/BHYT/BHTN are not
        // compulsory (Luật BHXH art. 2; Bộ luật Lao động 2019 art. 24).
        BigDecimal nonPaidDays = standardDays.subtract(payable.min(standardDays));
        BigDecimal threshold = rules.insuranceUnpaidDaysThreshold();
        boolean probation = refTerm.probation();
        boolean insured = baseSalary.signum() > 0 && !probation
                && (threshold == null || threshold.signum() <= 0 || nonPaidDays.compareTo(threshold) < 0);
        BigDecimal insuranceSalary = insured ? baseSalary : BigDecimal.ZERO;
        BigDecimal si = BigDecimal.ZERO, hi = BigDecimal.ZERO, ui = BigDecimal.ZERO;
        if (insured) {
            BigDecimal siBase = capped(baseSalary, rules.socialInsuranceCap());
            BigDecimal uiBase = capped(baseSalary, rules.unemploymentInsuranceCap());
            si = money(siBase.multiply(rules.socialInsuranceRate()));
            hi = money(siBase.multiply(rules.healthInsuranceRate()));
            ui = money(uiBase.multiply(rules.unemploymentInsuranceRate()));
        } else if (probation) {
            warnings.add("NO_INSURANCE_PROBATION");
        } else if (baseSalary.signum() > 0) {
            warnings.add("NO_INSURANCE_UNPAID_DAYS");
        }
        BigDecimal insuranceTotal = si.add(hi).add(ui);

        BigDecimal gross = proratedSalary.add(allowanceTotal).add(bonus);
        int dependents = Math.max(0, in.dependents());
        BigDecimal family = money(rules.personalDeduction()
                .add(rules.dependentDeduction().multiply(BigDecimal.valueOf(dependents))));
        BigDecimal taxable = gross;
        BigDecimal assessable = taxable.subtract(insuranceTotal).subtract(family).max(BigDecimal.ZERO);
        List<TaxSlice> slices = new ArrayList<>();
        BigDecimal pit = progressiveTax(rules.brackets(), assessable, slices);
        BigDecimal net = gross.subtract(insuranceTotal).subtract(pit).subtract(deduction);
        if (net.signum() < 0) warnings.add("NEGATIVE_NET_PAY");

        return new Result(refTerm.contractCode(), baseSalary, standardDays, scale2(worked), scale2(paidLeave),
                scale2(unpaidLeave), scale2(payable), proratedSalary, allowanceTotal, bonus, deduction, gross,
                insuranceSalary, si, hi, ui, dependents, family, taxable, assessable, pit, net,
                allowanceLines, segments, slices, warnings);
    }

    /** Monthly progressive tax; each slice keeps full precision and the total is rounded once to VND. */
    public static BigDecimal progressiveTax(List<TaxBracket> brackets, BigDecimal assessable, List<TaxSlice> slicesOut) {
        if (assessable == null || assessable.signum() <= 0 || brackets == null) return BigDecimal.ZERO;
        BigDecimal lower = BigDecimal.ZERO;
        BigDecimal total = BigDecimal.ZERO;
        for (TaxBracket b : brackets) {
            BigDecimal upper = b.upperBound();
            BigDecimal top = upper == null ? assessable : assessable.min(upper);
            BigDecimal slice = top.subtract(lower);
            if (slice.signum() > 0) {
                BigDecimal tax = slice.multiply(b.rate());
                total = total.add(tax);
                if (slicesOut != null) slicesOut.add(new TaxSlice(lower, upper, b.rate(), slice, money(tax)));
            }
            if (upper == null || assessable.compareTo(upper) <= 0) break;
            lower = upper;
        }
        return money(total);
    }

    public static BigDecimal standardDays(Rules rules, YearMonth ym) {
        if (rules.mode() == StandardDaysMode.FIXED) {
            return rules.fixedStandardDays().setScale(2, RoundingMode.HALF_UP);
        }
        int n = 0;
        for (LocalDate d = ym.atDay(1); !d.isAfter(ym.atEndOfMonth()); d = d.plusDays(1)) {
            if (isWorkingDay(rules.mode(), d)) n++;
        }
        return BigDecimal.valueOf(n).setScale(2, RoundingMode.HALF_UP);
    }

    static boolean isWorkingDay(StandardDaysMode mode, LocalDate d) {
        DayOfWeek w = d.getDayOfWeek();
        if (w == DayOfWeek.SUNDAY) return false;
        return w != DayOfWeek.SATURDAY || mode == StandardDaysMode.MON_TO_SAT;
    }

    /**
     * Contract in force on {@code d}: among contracts covering the day, the one whose salary took effect
     * most recently on or before {@code d} (renewals and salary-change contracts win over the older
     * contract once their salaryEffectiveDate is reached). If none has taken effect yet, the most
     * recently started covering contract is used.
     */
    static ContractTerm termOn(List<ContractTerm> contracts, LocalDate d) {
        ContractTerm best = null;
        ContractTerm fallback = null;
        for (ContractTerm c : contracts) {
            if (c.startDate().isAfter(d) || (c.endDate() != null && c.endDate().isBefore(d))) continue;
            if (fallback == null || c.startDate().isAfter(fallback.startDate())) fallback = c;
            if (effective(c).isAfter(d)) continue;
            if (best == null || effective(c).isAfter(effective(best))
                    || (effective(c).isEqual(effective(best)) && c.startDate().isAfter(best.startDate()))) {
                best = c;
            }
        }
        return best != null ? best : fallback;
    }

    private static LocalDate effective(ContractTerm c) {
        return c.salaryEffectiveDate() != null ? c.salaryEffectiveDate() : c.startDate();
    }

    static BigDecimal salaryOn(ContractTerm term, LocalDate d) {
        BigDecimal salary = term.basicSalary() == null ? BigDecimal.ZERO : term.basicSalary();
        SalaryChange latest = latestChange(term, d, true);
        return latest != null ? latest.basicSalary() : salary;
    }

    private static List<Line> allowancesOn(ContractTerm term, LocalDate d, List<String> warnings) {
        SalaryChange latest = latestChange(term, d, false);
        String json = latest != null ? latest.allowancesJson() : term.allowancesJson();
        return parseAllowances(json, warnings);
    }

    private static SalaryChange latestChange(ContractTerm term, LocalDate d, boolean salary) {
        if (term.changes() == null) return null;
        SalaryChange best = null;
        for (SalaryChange ch : term.changes()) {
            if (ch.effectiveDate() == null || ch.effectiveDate().isAfter(d)) continue;
            if (salary ? ch.basicSalary() == null : ch.allowancesJson() == null) continue;
            if (best == null || ch.effectiveDate().isAfter(best.effectiveDate())) best = ch;
        }
        return best;
    }

    /**
     * Reads the free-form contract {@code allowances} JSONB defensively. Accepted shapes:
     * {@code {"mealAllowance": 730000, "phone": "200000"}}, {@code [{"name": "x", "amount": 1}]} or a bare
     * number. Anything else (invalid JSON, negative or non-numeric values) is skipped and reported as a
     * warning, never fails the run. Amounts are monthly.
     */
    public static List<Line> parseAllowances(String json, List<String> warnings) {
        List<Line> out = new ArrayList<>();
        if (json == null || json.isBlank()) return out;
        JsonNode root;
        try {
            root = JSON.readTree(json);
        } catch (RuntimeException e) {
            addOnce(warnings, "ALLOWANCES_UNREADABLE");
            return out;
        }
        if (root == null || root.isNull() || root.isMissingNode()) return out;
        if (root.isNumber() || root.isString()) {
            addLine(out, "allowance", root, warnings);
        } else if (root.isObject()) {
            for (Map.Entry<String, JsonNode> e : root.properties()) {
                addLine(out, e.getKey(), e.getValue(), warnings);
            }
        } else if (root.isArray()) {
            for (JsonNode item : root) {
                if (!item.isObject()) {
                    addOnce(warnings, "ALLOWANCE_SKIPPED");
                    continue;
                }
                JsonNode name = item.get("name");
                String label = name != null && name.isString() && !name.asString().isBlank() ? name.asString() : "allowance";
                addLine(out, label, item.get("amount"), warnings);
            }
        } else {
            addOnce(warnings, "ALLOWANCES_UNREADABLE");
        }
        return out;
    }

    /** Allowances above 10^12 VND per month are treated as data errors and skipped with a warning. */
    static final int MAX_ALLOWANCE_INTEGER_DIGITS = 12;
    private static final int MAX_ALLOWANCE_TEXT = 40;

    private static void addLine(List<Line> out, String name, JsonNode value, List<String> warnings) {
        BigDecimal amount = null;
        try {
            if (value != null && value.isNumber()) {
                boolean finite = !value.isFloatingPointNumber() || Double.isFinite(value.doubleValue());
                amount = finite ? value.decimalValue() : null;
            } else if (value != null && value.isString()) {
                String raw = value.asString().trim().replace(",", "").replace("_", "");
                amount = raw.length() <= MAX_ALLOWANCE_TEXT ? new BigDecimal(raw) : null;
            }
        } catch (NumberFormatException | ArithmeticException e) {
            amount = null; // non-finite JSON number or unparsable text
        }
        // An absurd amount (typo or "1e10000000") must not stall or overflow the whole period.
        if (amount != null && amount.precision() - amount.scale() > MAX_ALLOWANCE_INTEGER_DIGITS) {
            amount = null;
        }
        if (amount == null || amount.signum() < 0) {
            addOnce(warnings, "ALLOWANCE_SKIPPED");
            return;
        }
        if (amount.signum() == 0) return;
        String label = name.length() > 60 ? name.substring(0, 60) : name;
        out.add(new Line(label, amount));
    }

    private static void addOnce(List<String> warnings, String w) {
        if (warnings != null && !warnings.contains(w)) warnings.add(w);
    }

    /**
     * Paid and unpaid leave fraction on {@code d}. A request's stored {@code totalDays} is distributed
     * over the Monday-to-Friday days it spans in proportion to the office hours it covers on each day
     * (the leave module counts Mon-Fri office hours), so a half first day stays a half day and
     * multi-month requests are split where they really fall. Spans without weights fall back to an even
     * spread.
     */
    static BigDecimal[] leaveOn(Rules rules, List<LeaveSpan> leaves, LocalDate d) {
        BigDecimal paid = BigDecimal.ZERO, unpaid = BigDecimal.ZERO;
        if (leaves == null) return new BigDecimal[]{paid, unpaid};
        DayOfWeek w = d.getDayOfWeek();
        if (w == DayOfWeek.SATURDAY || w == DayOfWeek.SUNDAY) return new BigDecimal[]{paid, unpaid};
        for (LeaveSpan l : leaves) {
            if (l.start() == null || l.end() == null || l.totalDays() == null) continue;
            LocalDate s = l.start().toLocalDate(), e = l.end().toLocalDate();
            if (d.isBefore(s) || d.isAfter(e)) continue;
            int span = 0;
            for (LocalDate x = s; !x.isAfter(e); x = x.plusDays(1)) {
                DayOfWeek xw = x.getDayOfWeek();
                if (xw != DayOfWeek.SATURDAY && xw != DayOfWeek.SUNDAY) span++;
            }
            if (span == 0) continue;
            BigDecimal share = l.totalDays().divide(BigDecimal.valueOf(span), SCALE, RoundingMode.HALF_UP).min(ONE);
            BigDecimal weightSum = l.dayWeights() == null ? BigDecimal.ZERO
                    : l.dayWeights().values().stream().reduce(BigDecimal.ZERO, BigDecimal::add);
            if (weightSum.signum() > 0) {
                BigDecimal weight = l.dayWeights().getOrDefault(d, BigDecimal.ZERO);
                share = l.totalDays().multiply(weight).divide(weightSum, SCALE, RoundingMode.HALF_UP).min(ONE);
            }
            String type = l.leaveType() == null ? "" : l.leaveType().trim().toUpperCase(Locale.ROOT);
            if (rules.unpaidLeaveTypes().contains(type)) unpaid = unpaid.add(share);
            else paid = paid.add(share);
        }
        return new BigDecimal[]{paid, unpaid};
    }

    /**
     * Office minutes of [start, end] on each Monday-to-Friday day, lunch excluded. Mirrors
     * LeaveService#calculateActualLeaveDays so the weights add up to the request's totalDays x 480.
     */
    static Map<LocalDate, BigDecimal> officeMinutesByDay(LocalDateTime start, LocalDateTime end, WorkHours h) {
        Map<LocalDate, BigDecimal> out = new LinkedHashMap<>();
        if (start == null || end == null || h == null || h.start() == null || h.end() == null || !start.isBefore(end)) {
            return out;
        }
        for (LocalDate d = start.toLocalDate(); !d.isAfter(end.toLocalDate()); d = d.plusDays(1)) {
            DayOfWeek w = d.getDayOfWeek();
            if (w == DayOfWeek.SATURDAY || w == DayOfWeek.SUNDAY) continue;
            LocalDateTime from = max(start, d.atTime(h.start()));
            LocalDateTime to = min(end, d.atTime(h.end()));
            if (!from.isBefore(to)) continue;
            long minutes = java.time.Duration.between(from, to).toMinutes();
            if (h.lunchStart() != null && h.lunchEnd() != null) {
                LocalDateTime ls = max(from, d.atTime(h.lunchStart()));
                LocalDateTime le = min(to, d.atTime(h.lunchEnd()));
                if (ls.isBefore(le)) minutes -= java.time.Duration.between(ls, le).toMinutes();
            }
            if (minutes > 0) out.put(d, BigDecimal.valueOf(minutes));
        }
        return out;
    }

    private static LocalDateTime max(LocalDateTime a, LocalDateTime b) {
        return a.isAfter(b) ? a : b;
    }

    private static LocalDateTime min(LocalDateTime a, LocalDateTime b) {
        return a.isBefore(b) ? a : b;
    }

    private static BigDecimal capped(BigDecimal salary, BigDecimal cap) {
        return cap == null || cap.signum() <= 0 ? salary : salary.min(cap);
    }

    static BigDecimal money(BigDecimal v) {
        return v.setScale(0, RoundingMode.HALF_UP);
    }

    private static BigDecimal scale2(BigDecimal v) {
        return v.setScale(2, RoundingMode.HALF_UP);
    }

    private record DayPay(LocalDate day, ContractTerm term, BigDecimal salary, List<Line> allowances, BigDecimal payable) {
    }

    private static final class SegmentBuilder {
        private final ContractTerm term;
        private final BigDecimal salary;
        private final LocalDate from;
        private LocalDate to;
        private BigDecimal payable = BigDecimal.ZERO;
        private BigDecimal amount = BigDecimal.ZERO;

        SegmentBuilder(DayPay first) {
            this.term = first.term;
            this.salary = first.salary;
            this.from = first.day;
            this.to = first.day;
        }

        boolean matches(DayPay dp) {
            return dp.term == term && dp.salary.compareTo(salary) == 0;
        }

        void add(DayPay dp, BigDecimal dayAmount) {
            to = dp.day;
            payable = payable.add(dp.payable);
            amount = amount.add(dayAmount);
        }

        Segment build() {
            return new Segment(from, to, term.contractCode(), money(salary), scale2(payable), money(amount));
        }
    }
}
