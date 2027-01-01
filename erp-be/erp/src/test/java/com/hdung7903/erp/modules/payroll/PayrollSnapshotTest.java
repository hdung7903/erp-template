package com.hdung7903.erp.modules.payroll;

import com.hdung7903.erp.modules.hrm.repository.ContractRepository;
import com.hdung7903.erp.modules.payroll.dto.CreatePayrollAdjustmentRequest;
import com.hdung7903.erp.modules.payroll.dto.CreatePayrollPeriodRequest;
import com.hdung7903.erp.modules.payroll.dto.PayrollPeriodDto;
import com.hdung7903.erp.modules.payroll.repository.PayrollPeriodRepository;
import com.hdung7903.erp.modules.payroll.service.PayrollService;
import com.hdung7903.erp.modules.user.entity.User;
import com.hdung7903.erp.modules.user.repository.RoleRepository;
import com.hdung7903.erp.modules.user.repository.UserRepository;
import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;

import static org.assertj.core.api.Assertions.assertThat;

/** The settings snapshot stored on a period must describe the rules its current payslips were computed with. */
@SpringBootTest
@Transactional
class PayrollSnapshotTest {

    @Autowired PayrollService service;
    @Autowired PayrollPeriodRepository periods;
    @Autowired UserRepository users;
    @Autowired RoleRepository roles;
    @Autowired ContractRepository contracts;
    @Autowired EntityManager em;

    @Test
    void recalculationTriggeredByAnAdjustmentRefreshesTheSnapshot() {
        em.createNativeQuery("DELETE FROM payroll_periods WHERE period_year = 2033").executeUpdate();
        em.createNativeQuery("UPDATE payroll_settings SET require_timekeeping = false").executeUpdate();
        PayrollFixtures fx = new PayrollFixtures(users, roles, contracts);
        User hr = fx.user("HR_MANAGER", "HR Snapshot");
        User alice = fx.user("DEVELOPER", "Alice Snapshot");
        fx.contract(alice, LocalDate.of(2030, 1, 1), null, 30_000_000, null);
        PayrollPeriodDto p = service.createPeriod(new CreatePayrollPeriodRequest(2033, 1), hr);
        service.calculate(p.getId(), hr);

        em.createNativeQuery("UPDATE payroll_settings SET personal_deduction = 15500000").executeUpdate();
        em.flush();
        em.clear();
        service.addAdjustment(p.getId(), new CreatePayrollAdjustmentRequest(alice.getId(), "BONUS", BigDecimal.TEN, "x"), hr);
        em.flush();
        em.clear();

        String snapshot = periods.findById(p.getId()).orElseThrow().getSettingsSnapshot();
        assertThat(snapshot).contains("15500000");
        BigDecimal family = service.payslipsOfPeriod(p.getId()).stream()
                .filter(s -> s.getUserId().equals(alice.getId())).findFirst().orElseThrow().getFamilyDeduction();
        assertThat(family).isEqualByComparingTo("15500000");
    }
}
