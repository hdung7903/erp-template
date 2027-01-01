package com.hdung7903.erp.modules.payroll;

import com.hdung7903.erp.modules.hrm.entity.ContractAmendment;
import com.hdung7903.erp.modules.hrm.entity.LeaveRequest;
import com.hdung7903.erp.modules.hrm.entity.Timekeeping;
import com.hdung7903.erp.modules.hrm.repository.ContractAmendmentRepository;
import com.hdung7903.erp.modules.hrm.repository.ContractRepository;
import com.hdung7903.erp.modules.hrm.repository.LeaveRequestRepository;
import com.hdung7903.erp.modules.hrm.repository.TimekeepingRepository;
import com.hdung7903.erp.modules.payroll.dto.*;
import com.hdung7903.erp.modules.payroll.service.PayrollService;
import com.hdung7903.erp.modules.user.entity.User;
import com.hdung7903.erp.modules.user.repository.RoleRepository;
import com.hdung7903.erp.modules.user.repository.UserRepository;
import com.hdung7903.erp.shared.audit.AuditLog;
import com.hdung7903.erp.shared.audit.AuditLogRepository;
import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.YearMonth;
import java.util.List;
import java.util.NoSuchElementException;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/** Real PostgreSQL (Testcontainers): state machine, immutability, audit and the HRM data feeding the run. */
@SpringBootTest
@Transactional
class PayrollIntegrationTest {

    /** March 2031: no seeded demo period can collide with it. */
    static final YearMonth YM = YearMonth.of(2031, 3);

    @Autowired PayrollService service;
    @Autowired UserRepository users;
    @Autowired RoleRepository roles;
    @Autowired ContractRepository contracts;
    @Autowired ContractAmendmentRepository amendments;
    @Autowired TimekeepingRepository timekeeping;
    @Autowired LeaveRequestRepository leaves;
    @Autowired AuditLogRepository auditLogs;
    @Autowired EntityManager em;

    PayrollFixtures fx;
    User hr, checker, alice, bob, carol;

    @BeforeEach
    void setUp() {
        fx = new PayrollFixtures(users, roles, contracts);
        // Any period already in the DB for this month (left by another run) would make creation fail.
        em.createNativeQuery("DELETE FROM payroll_periods WHERE period_year = 2031").executeUpdate();
        em.createNativeQuery("UPDATE payroll_settings SET require_timekeeping = false").executeUpdate();
        hr = fx.user("HR_MANAGER", "HR Tester");
        checker = fx.user("HR_MANAGER", "HR Checker");
        alice = fx.user("DEVELOPER", "Alice Payroll");
        bob = fx.user("DEVELOPER", "Bob Payroll");
        carol = fx.user("DEVELOPER", "Carol NoContract");
        fx.contract(alice, LocalDate.of(2030, 1, 1), null, 30_000_000, "{\"mealAllowance\": 730000}");
        fx.contract(bob, YM.atDay(17), null, 21_000_000, null); // Monday 17 March 2031
        em.flush();
    }

    PayrollPeriodDto create() {
        return service.createPeriod(new CreatePayrollPeriodRequest(YM.getYear(), YM.getMonthValue()), hr);
    }

    PayslipDto slipOf(UUID periodId, User u) {
        return service.payslipsOfPeriod(periodId).stream().filter(s -> s.getUserId().equals(u.getId())).findFirst().orElse(null);
    }

    @Test
    void fullLifecycleWithImmutabilityAndAudit() {
        PayrollPeriodDto p = create();
        assertThat(p.getStatus()).isEqualTo("DRAFT");
        assertThatThrownBy(this::create).isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> service.approve(p.getId(), checker, true)).isInstanceOf(IllegalStateException.class);
        assertThatThrownBy(() -> service.markPaid(p.getId(), hr, true)).isInstanceOf(IllegalStateException.class);
        assertThatThrownBy(() -> service.reopen(p.getId(), hr)).isInstanceOf(IllegalStateException.class);

        PayrollPeriodDto calc = service.calculate(p.getId(), hr);
        assertThat(calc.getStatus()).isEqualTo("CALCULATED");
        assertThat(calc.getCalculatedAt()).isNotNull();
        PayslipDto a = slipOf(p.getId(), alice);
        PayslipDto b = slipOf(p.getId(), bob);
        assertThat(slipOf(p.getId(), carol)).isNull();
        assertThat(a.getProratedSalary()).isEqualByComparingTo("30000000");
        assertThat(a.getAllowanceTotal()).isEqualByComparingTo("730000");
        // March 2031 has 21 weekdays; Bob works 17-31 March = 11 of them.
        assertThat(a.getStandardDays()).isEqualByComparingTo("21");
        assertThat(b.getPayableDays()).isEqualByComparingTo("11");
        assertThat(b.getProratedSalary()).isEqualByComparingTo("11000000");
        // 21 - 11 = 10 non-paid days, below the 14-day threshold: insured on the full 21M (10.5%).
        assertThat(b.getInsuranceTotal()).isEqualByComparingTo("2205000");
        BigDecimal netBefore = a.getNetPay();

        PayrollAdjustmentDto bonus = service.addAdjustment(p.getId(),
                new CreatePayrollAdjustmentRequest(alice.getId(), "BONUS", new BigDecimal("1000000"), " Thưởng quý "), hr);
        assertThat(bonus.getReason()).isEqualTo("Thưởng quý");
        PayslipDto a2 = slipOf(p.getId(), alice);
        assertThat(a2.getBonusTotal()).isEqualByComparingTo("1000000");
        assertThat(a2.getNetPay()).isGreaterThan(netBefore);
        assertThat(a2.getAdjustments()).hasSize(1);
        assertThatThrownBy(() -> service.addAdjustment(p.getId(),
                new CreatePayrollAdjustmentRequest(carol.getId(), "BONUS", BigDecimal.ONE, "x"), hr))
                .isInstanceOf(IllegalArgumentException.class);

        PayrollPeriodDto reopened = service.reopen(p.getId(), hr);
        assertThat(reopened.getStatus()).isEqualTo("DRAFT");
        assertThat(service.payslipsOfPeriod(p.getId())).isEmpty();
        assertThat(service.adjustments(p.getId())).hasSize(1);

        service.calculate(p.getId(), hr);
        assertThat(slipOf(p.getId(), alice).getBonusTotal()).isEqualByComparingTo("1000000");

        PayrollPeriodDto approved = service.approve(p.getId(), checker, true);
        assertThat(approved.getStatus()).isEqualTo("APPROVED");
        assertThat(approved.getApprovedBy()).isEqualTo(checker.getEmail());
        assertThat(approved.getTotals().getEmployees()).isGreaterThanOrEqualTo(2);

        // Immutable from here on.
        assertThatThrownBy(() -> service.calculate(p.getId(), hr)).isInstanceOf(IllegalStateException.class);
        assertThatThrownBy(() -> service.reopen(p.getId(), hr)).isInstanceOf(IllegalStateException.class);
        assertThatThrownBy(() -> service.addAdjustment(p.getId(),
                new CreatePayrollAdjustmentRequest(alice.getId(), "BONUS", BigDecimal.TEN, "late"), hr))
                .isInstanceOf(IllegalStateException.class);
        assertThatThrownBy(() -> service.deleteAdjustment(bonus.getId(), hr)).isInstanceOf(IllegalStateException.class);
        assertThatThrownBy(() -> service.deletePeriod(p.getId(), hr)).isInstanceOf(IllegalStateException.class);

        PayrollPeriodDto paid = service.markPaid(p.getId(), hr, true);
        assertThat(paid.getStatus()).isEqualTo("PAID");
        assertThat(paid.getPaidBy()).isEqualTo(hr.getEmail());
        assertThatThrownBy(() -> service.markPaid(p.getId(), hr, true)).isInstanceOf(IllegalStateException.class);
        assertThatThrownBy(() -> service.approve(p.getId(), checker, true)).isInstanceOf(IllegalStateException.class);
        assertThatThrownBy(() -> service.calculate(p.getId(), hr)).isInstanceOf(IllegalStateException.class);

        List<String> actions = auditLogs.findAll().stream().filter(l -> p.getId().equals(l.getEntityId()))
                .filter(l -> hr.getEmail().equals(l.getUserEmail())).map(AuditLog::getAction).toList();
        assertThat(actions).contains("CREATE_PAYROLL", "CALCULATE_PAYROLL", "ADJUST_PAYROLL", "REOPEN_PAYROLL",
                "PAY_PAYROLL");
        assertThat(auditLogs.findAll().stream().filter(l -> p.getId().equals(l.getEntityId()))
                .filter(l -> checker.getEmail().equals(l.getUserEmail())).map(AuditLog::getAction))
                .contains("APPROVE_PAYROLL");

        Long notes = em.createQuery("SELECT COUNT(n) FROM Notification n WHERE n.user.id = :u AND n.notificationType = 'PAYSLIP'", Long.class)
                .setParameter("u", alice.getId()).getSingleResult();
        assertThat(notes).isEqualTo(2L); // approved + paid
    }

    @Test
    void employeeSeesOnlyOwnReleasedPayslips() {
        PayrollPeriodDto p = create();
        service.calculate(p.getId(), hr);
        UUID aliceSlip = slipOf(p.getId(), alice).getId();
        UUID bobSlip = slipOf(p.getId(), bob).getId();

        assertThat(service.myPayslips(alice)).noneMatch(s -> s.getPeriodId().equals(p.getId()));
        assertThatThrownBy(() -> service.payslipForViewer(aliceSlip, alice, false)).isInstanceOf(NoSuchElementException.class);
        assertThat(service.payslipForViewer(aliceSlip, hr, true).getUserId()).isEqualTo(alice.getId());

        service.approve(p.getId(), checker, false);
        assertThat(service.myPayslips(alice)).anyMatch(s -> s.getId().equals(aliceSlip));
        assertThat(service.myPayslips(alice)).allMatch(s -> s.getUserId().equals(alice.getId()));
        assertThat(service.payslipForViewer(aliceSlip, alice, false).getNetPay()).isNotNull();
        assertThatThrownBy(() -> service.payslipForViewer(bobSlip, alice, false)).isInstanceOf(NoSuchElementException.class);
        assertThatThrownBy(() -> service.payslipForViewer(UUID.randomUUID(), alice, false)).isInstanceOf(NoSuchElementException.class);
    }

    @Test
    void deleteOnlyDraftAndDeleteAdjustmentRecalculates() {
        PayrollPeriodDto p = create();
        service.calculate(p.getId(), hr);
        PayrollAdjustmentDto d = service.addAdjustment(p.getId(),
                new CreatePayrollAdjustmentRequest(alice.getId(), "DEDUCTION", new BigDecimal("500000"), "Tạm ứng"), hr);
        assertThat(slipOf(p.getId(), alice).getDeductionTotal()).isEqualByComparingTo("500000");
        service.deleteAdjustment(d.getId(), hr);
        assertThat(slipOf(p.getId(), alice).getDeductionTotal()).isEqualByComparingTo("0");
        assertThatThrownBy(() -> service.deletePeriod(p.getId(), hr)).isInstanceOf(IllegalStateException.class);
        service.reopen(p.getId(), hr);
        service.deletePeriod(p.getId(), hr);
        assertThatThrownBy(() -> service.getPeriod(p.getId())).isInstanceOf(NoSuchElementException.class);
    }

    @Test
    void timekeepingLeavesAmendmentsAndDependentsFeedTheRun() {
        em.createNativeQuery("UPDATE payroll_settings SET require_timekeeping = true").executeUpdate();
        var c = contracts.findByUserId(alice.getId()).get(0);
        amendments.save(ContractAmendment.builder().contract(c).amendmentDate(YM.atDay(1))
                .effectiveDate(YM.atDay(17)).newBasicSalary(new BigDecimal("42000000")).build());
        // Alice punches every weekday except Mon 10 March (unpaid leave) and Tue 11 March (annual leave).
        for (LocalDate d = YM.atDay(1); !d.isAfter(YM.atEndOfMonth()); d = d.plusDays(1)) {
            if (d.getDayOfWeek().getValue() > 5 || d.getDayOfMonth() == 10 || d.getDayOfMonth() == 11) continue;
            timekeeping.save(Timekeeping.builder().user(alice).workDate(d).checkIn(d.atTime(8, 30)).checkOut(d.atTime(17, 30)).build());
        }
        leaves.save(LeaveRequest.builder().user(alice).leaveType("UNPAID").startDate(YM.atDay(10).atTime(8, 30))
                .endDate(YM.atDay(10).atTime(17, 30)).totalDays(BigDecimal.ONE).reason("x").status("APPROVED").build());
        leaves.save(LeaveRequest.builder().user(alice).leaveType("ANNUAL").startDate(YM.atDay(11).atTime(8, 30))
                .endDate(YM.atDay(11).atTime(17, 30)).totalDays(BigDecimal.ONE).reason("x").status("APPROVED").build());
        leaves.save(LeaveRequest.builder().user(alice).leaveType("UNPAID").startDate(YM.atDay(12).atTime(8, 30))
                .endDate(YM.atDay(12).atTime(17, 30)).totalDays(BigDecimal.ONE).reason("pending").status("PENDING").build());
        service.updateDependents(alice.getId(), 2, hr);
        em.flush();

        PayrollPeriodDto p = create();
        service.calculate(p.getId(), hr);
        PayslipDto a = slipOf(p.getId(), alice);
        assertThat(a.getWorkedDays()).isEqualByComparingTo("19");
        assertThat(a.getPaidLeaveDays()).isEqualByComparingTo("1");
        assertThat(a.getUnpaidLeaveDays()).isEqualByComparingTo("1");
        assertThat(a.getPayableDays()).isEqualByComparingTo("20");
        // 3-14 March: 9 payable days at 30M (10th unpaid) ; 17-31 March: 11 days at 42M ; standard 21
        BigDecimal expected = new BigDecimal("30000000").multiply(BigDecimal.valueOf(9))
                .add(new BigDecimal("42000000").multiply(BigDecimal.valueOf(11)))
                .divide(BigDecimal.valueOf(21), 0, java.math.RoundingMode.HALF_UP);
        assertThat(a.getProratedSalary()).isEqualByComparingTo(expected);
        assertThat(a.getBaseSalary()).isEqualByComparingTo("42000000");
        assertThat(a.getSegments()).hasSize(2);
        assertThat(a.getDependents()).isEqualTo(2);
        assertThat(a.getFamilyDeduction()).isEqualByComparingTo("27900000"); // 15.5M + 2 x 6.2M (seeded 2026 rules)
        // Bob has no punches at all: nothing payable, no insurance.
        PayslipDto b = slipOf(p.getId(), bob);
        assertThat(b.getPayableDays()).isEqualByComparingTo("0");
        assertThat(b.getInsuranceTotal()).isEqualByComparingTo("0");
        assertThat(b.getWarnings()).contains("NO_INSURANCE_UNPAID_DAYS");
        assertThat(service.employees()).anyMatch(e -> e.getUserId().equals(alice.getId()) && e.getDependents() == 2);
    }

    @Test
    void makerChecker_calculatorAndAdjusterCannotApprove_anotherManagerCan() {
        PayrollPeriodDto p = create();
        service.calculate(p.getId(), hr);
        assertThatThrownBy(() -> service.approve(p.getId(), hr, false))
                .isInstanceOf(IllegalStateException.class).hasMessageContaining("không được tự duyệt");

        // checker enters a bonus (which recalculates as checker); the earlier calculator hr may now approve,
        // but checker, who entered an adjustment, may not.
        service.addAdjustment(p.getId(),
                new CreatePayrollAdjustmentRequest(alice.getId(), "BONUS", new BigDecimal("500000"), "Thưởng"), checker);
        service.calculate(p.getId(), checker);
        assertThatThrownBy(() -> service.approve(p.getId(), checker, false)).isInstanceOf(IllegalStateException.class);
        assertThat(service.approve(p.getId(), hr, false).getApprovedBy()).isEqualTo(hr.getEmail());
    }

    @Test
    void makerChecker_nobodyAdjustsTheirOwnPayslip() {
        PayrollPeriodDto p = create();
        assertThatThrownBy(() -> service.addAdjustment(p.getId(),
                new CreatePayrollAdjustmentRequest(hr.getId(), "BONUS", new BigDecimal("500000"), "Tự thưởng"), hr))
                .isInstanceOf(IllegalStateException.class).hasMessageContaining("chính mình");

        PayrollAdjustmentDto deduction = service.addAdjustment(p.getId(),
                new CreatePayrollAdjustmentRequest(alice.getId(), "DEDUCTION", new BigDecimal("200000"), "Tạm ứng"), hr);
        assertThatThrownBy(() -> service.deleteAdjustment(deduction.getId(), alice))
                .isInstanceOf(IllegalStateException.class).hasMessageContaining("chính mình");
        service.deleteAdjustment(deduction.getId(), checker);
    }

    @Test
    void makerChecker_systemRunsAreExempt() {
        PayrollPeriodDto p = create();
        service.calculate(p.getId(), null);
        assertThat(service.approve(p.getId(), null, false).getStatus()).isEqualTo("APPROVED");
    }
}
