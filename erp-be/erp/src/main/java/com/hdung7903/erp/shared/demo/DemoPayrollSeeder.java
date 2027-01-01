package com.hdung7903.erp.shared.demo;

import com.hdung7903.erp.modules.hrm.entity.Contract;
import com.hdung7903.erp.modules.hrm.entity.ContractAmendment;
import com.hdung7903.erp.modules.hrm.entity.LeaveRequest;
import com.hdung7903.erp.modules.hrm.entity.Timekeeping;
import com.hdung7903.erp.modules.hrm.repository.ContractAmendmentRepository;
import com.hdung7903.erp.modules.hrm.repository.ContractRepository;
import com.hdung7903.erp.modules.hrm.repository.LeaveRequestRepository;
import com.hdung7903.erp.modules.hrm.repository.TimekeepingRepository;
import com.hdung7903.erp.modules.payroll.dto.CreatePayrollAdjustmentRequest;
import com.hdung7903.erp.modules.payroll.dto.CreatePayrollPeriodRequest;
import com.hdung7903.erp.modules.payroll.dto.PayrollPeriodDto;
import com.hdung7903.erp.modules.payroll.entity.PayrollEmployeeProfile;
import com.hdung7903.erp.modules.payroll.repository.PayrollEmployeeProfileRepository;
import com.hdung7903.erp.modules.payroll.repository.PayrollPeriodRepository;
import com.hdung7903.erp.modules.payroll.service.PayrollService;
import com.hdung7903.erp.modules.user.entity.User;
import com.hdung7903.erp.modules.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.YearMonth;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;

/**
 * Fake but plausible payroll for the demo accounts: an HR contract each (one mid-month joiner, one
 * salary amendment), dependents, attendance and a few leaves for the last three months, then the
 * periods M-3 and M-2 PAID and M-1 CALCULATED so HR visitors can review, adjust and approve.
 * Every step is idempotent; periods are only created when no payroll period exists.
 */
@Slf4j
@Component
@RequiredArgsConstructor
@ConditionalOnProperty(name = "app.demo.enabled", havingValue = "true")
public class DemoPayrollSeeder {

    /** email prefix, monthly basic salary, dependents, allowances JSON. */
    private static final Object[][] STAFF = {
            {"admin", 60_000_000L, 2, "{\"responsibility\": 5000000, \"mealAllowance\": 730000}"},
            {"hr", 28_000_000L, 1, "{\"mealAllowance\": 730000, \"phone\": 300000}"},
            {"pm", 38_000_000L, 1, "{\"mealAllowance\": 730000, \"responsibility\": 2000000}"},
            {"dev", 25_000_000L, 0, "{\"mealAllowance\": 730000}"},
            {"linh.tran", 45_000_000L, 2, "{\"mealAllowance\": 730000, \"responsibility\": 3000000}"},
            {"nam.le", 22_000_000L, 0, "{\"mealAllowance\": 730000}"},
            {"an.pham", 20_000_000L, 1, "{\"mealAllowance\": 730000}"},
            {"huy.vo", 14_000_000L, 0, "[{\"name\": \"mealAllowance\", \"amount\": 730000}]"},
    };
    private static final String DOMAIN = "@hdung7903.id.vn";
    private static final String LEAVE_MARK = "[demo-payroll] ";

    private final UserRepository userRepository;
    private final ContractRepository contractRepository;
    private final ContractAmendmentRepository amendmentRepository;
    private final TimekeepingRepository timekeepingRepository;
    private final LeaveRequestRepository leaveRequestRepository;
    private final PayrollEmployeeProfileRepository profileRepository;
    private final PayrollPeriodRepository periodRepository;
    private final PayrollService payrollService;

    public void seed(LocalDate today) {
        YearMonth m1 = YearMonth.from(today).minusMonths(1);
        YearMonth m2 = m1.minusMonths(1);
        YearMonth m3 = m2.minusMonths(1);
        LocalDate contractStart = m3.minusMonths(3).atDay(1);

        LocalDate devLeave = firstWeekday(m1, 10), namLeave = firstWeekday(m1, 17);
        Set<String> leaveDays = Set.of("dev|" + devLeave, "nam.le|" + namLeave);
        for (Object[] row : STAFF) {
            User u = userRepository.findByEmail(row[0] + DOMAIN).orElse(null);
            if (u == null) continue;
            String prefix = (String) row[0];
            // Huy joins in the middle of M-3 to show proration of a mid-month start.
            LocalDate start = "huy.vo".equals(prefix) ? m3.atDay(15) : contractStart;
            Contract c = ensureContract(u, prefix, start, BigDecimal.valueOf((Long) row[1]), (String) row[3]);
            if ("linh.tran".equals(prefix) && c != null) ensureRaise(c, m1.atDay(16), BigDecimal.valueOf(48_000_000L));
            if (!profileRepository.existsById(u.getId())) {
                profileRepository.save(PayrollEmployeeProfile.builder().userId(u.getId()).dependents((Integer) row[2]).build());
            }
            ensureAttendance(u, prefix, start.isAfter(m3.atDay(1)) ? start : m3.atDay(1), m1.atEndOfMonth(), leaveDays);
        }
        ensureLeave("dev", "ANNUAL", devLeave, "Nghỉ phép năm");
        ensureLeave("nam.le", "UNPAID", namLeave, "Việc gia đình (không lương)");

        if (periodRepository.count() > 0) return;
        PayrollPeriodDto p3 = create(m3);
        payrollService.calculate(p3.getId(), null);
        payrollService.approve(p3.getId(), null, false);
        payrollService.markPaid(p3.getId(), null, false);

        PayrollPeriodDto p2 = create(m2);
        adjust(p2, "linh.tran", "BONUS", 5_000_000L, "Thưởng dẫn dắt dự án HDW");
        payrollService.calculate(p2.getId(), null);
        payrollService.approve(p2.getId(), null, false);
        payrollService.markPaid(p2.getId(), null, false);

        PayrollPeriodDto p1 = create(m1);
        adjust(p1, "dev", "BONUS", 3_000_000L, "Thưởng hoàn thành Release 1.0");
        adjust(p1, "nam.le", "DEDUCTION", 2_000_000L, "Hoàn tạm ứng lương");
        payrollService.calculate(p1.getId(), null);
        log.info("Demo payroll seeded: {} PAID, {} PAID, {} CALCULATED", m3, m2, m1);
    }

    private PayrollPeriodDto create(YearMonth ym) {
        return payrollService.createPeriod(new CreatePayrollPeriodRequest(ym.getYear(), ym.getMonthValue()), null);
    }

    private void adjust(PayrollPeriodDto p, String prefix, String type, long amount, String reason) {
        userRepository.findByEmail(prefix + DOMAIN).ifPresent(u -> payrollService.addAdjustment(p.getId(),
                new CreatePayrollAdjustmentRequest(u.getId(), type, BigDecimal.valueOf(amount), reason), null));
    }

    private Contract ensureContract(User u, String prefix, LocalDate start, BigDecimal salary, String allowances) {
        List<Contract> existing = contractRepository.findByUserId(u.getId());
        if (!existing.isEmpty()) {
            return existing.stream().filter(c -> c.getContractCode().startsWith("HD-DEMO-")).findFirst().orElse(null);
        }
        return contractRepository.save(Contract.builder().user(u)
                .contractCode("HD-DEMO-" + prefix.replace(".", "-").toUpperCase(Locale.ROOT))
                .contractType("huy.vo".equals(prefix) ? "FIXED_TERM" : "PERMANENT")
                .startDate(start).endDate("huy.vo".equals(prefix) ? start.plusYears(1).minusDays(1) : null)
                .basicSalary(salary).allowances(allowances)
                .insuranceInfo("BHXH, BHYT, BHTN theo quy định").salaryEffectiveDate(start).status("ACTIVE").build());
    }

    private void ensureRaise(Contract c, LocalDate effective, BigDecimal newSalary) {
        boolean exists = amendmentRepository.findByContractIds(List.of(c.getId())).stream()
                .anyMatch(a -> effective.equals(a.getEffectiveDate()));
        if (exists) return;
        amendmentRepository.save(ContractAmendment.builder().contract(c).amendmentDate(effective.minusDays(5))
                .effectiveDate(effective).newBasicSalary(newSalary).note("Điều chỉnh lương sau đánh giá giữa kỳ").build());
    }

    /** Weekday attendance, minus leave days; An misses one day a month so the review shows an absence. */
    private void ensureAttendance(User u, String prefix, LocalDate from, LocalDate to, Set<String> leaveDays) {
        Set<LocalDate> have = new HashSet<>();
        timekeepingRepository.findByUserIdAndWorkDateBetween(u.getId(), from, to).forEach(t -> have.add(t.getWorkDate()));
        int skipDay = 3 + Math.abs(prefix.hashCode()) % 20; // deterministic
        List<Timekeeping> rows = new java.util.ArrayList<>();
        for (LocalDate d = from; !d.isAfter(to); d = d.plusDays(1)) {
            if (d.getDayOfWeek() == DayOfWeek.SATURDAY || d.getDayOfWeek() == DayOfWeek.SUNDAY || have.contains(d)) continue;
            if ("an.pham".equals(prefix) && d.getDayOfMonth() == skipDay) continue;
            if (leaveDays.contains(prefix + "|" + d)) continue;
            int minute = Math.abs((prefix + d).hashCode()) % 40;
            rows.add(Timekeeping.builder().user(u).workDate(d)
                    .checkIn(d.atTime(8, 5 + minute)).checkOut(d.atTime(17, 35 + minute % 20))
                    .ipAddress("127.0.0.1").status(minute > 25 ? "LATE" : "NORMAL").build());
        }
        timekeepingRepository.saveAll(rows);
    }

    private void ensureLeave(String prefix, String type, LocalDate day, String reason) {
        User u = userRepository.findByEmail(prefix + DOMAIN).orElse(null);
        if (u == null) return;
        boolean exists = leaveRequestRepository.findByUserId(u.getId()).stream()
                .anyMatch(l -> l.getReason() != null && l.getReason().startsWith(LEAVE_MARK) && l.getStartDate().toLocalDate().equals(day));
        if (exists) return;
        leaveRequestRepository.save(LeaveRequest.builder().user(u).leaveType(type)
                .startDate(day.atTime(8, 30)).endDate(day.atTime(17, 30)).totalDays(BigDecimal.ONE)
                .reason(LEAVE_MARK + reason).status("APPROVED").createdAt(LocalDateTime.now()).build());
    }

    private static LocalDate firstWeekday(YearMonth ym, int fromDay) {
        LocalDate d = ym.atDay(Math.min(fromDay, ym.lengthOfMonth()));
        while (d.getDayOfWeek() == DayOfWeek.SATURDAY || d.getDayOfWeek() == DayOfWeek.SUNDAY) d = d.plusDays(1);
        return d;
    }
}
