package com.hdung7903.erp.shared.demo;

import com.hdung7903.erp.modules.issue.repository.IssueRepository;
import com.hdung7903.erp.modules.project.repository.ProjectRepository;
import com.hdung7903.erp.modules.worklog.repository.WorkLogRepository;
import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.transaction.annotation.Transactional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

@SpringBootTest(properties = "app.demo.enabled=true")
@Transactional
class DemoDataSeederTest {

    @Autowired DemoDataSeeder seeder;
    @Autowired ProjectRepository projectRepository;
    @Autowired IssueRepository issueRepository;
    @Autowired WorkLogRepository workLogRepository;
    @Autowired EntityManager em;
    @Autowired DemoPayrollSeeder payrollSeeder;
    @Autowired com.hdung7903.erp.modules.payroll.repository.PayrollPeriodRepository periods;
    @Autowired com.hdung7903.erp.modules.payroll.repository.PayslipRepository payslips;
    @Autowired com.hdung7903.erp.modules.hrm.repository.ContractRepository contracts;
    @Autowired com.hdung7903.erp.modules.hrm.repository.TimekeepingRepository timekeeping;

    @Test
    void seedsOnEmptyAndIsIdempotent() {
        // Park pre-existing local data (rolled back with the test transaction)
        em.createNativeQuery("UPDATE issues SET issue_key = 'X-' || substr(id::text,1,8)").executeUpdate();
        em.createNativeQuery("UPDATE projects SET deleted = true, project_key = 'X' || substr(id::text,1,8)").executeUpdate();
        em.flush();
        em.clear();
        assertEquals(0, projectRepository.count());

        seeder.run(null);
        em.flush();
        assertEquals(2, projectRepository.count());
        assertTrue(issueRepository.count() >= 20);
        assertTrue(workLogRepository.count() > 20);

        seeder.run(null); // second run is a no-op
        assertEquals(2, projectRepository.count());
    }

    @Test
    void seedsPayrollOnceWithReleasedAndReviewablePeriods() {
        em.createNativeQuery("DELETE FROM payroll_periods").executeUpdate();
        java.time.LocalDate today = java.time.LocalDate.now();
        payrollSeeder.seed(today);
        em.flush();
        java.time.YearMonth m1 = java.time.YearMonth.from(today).minusMonths(1);
        var p1 = periods.findByYearAndMonth(m1.getYear(), m1.getMonthValue()).orElseThrow();
        var p2 = periods.findByYearAndMonth(m1.minusMonths(1).getYear(), m1.minusMonths(1).getMonthValue()).orElseThrow();
        var p3 = periods.findByYearAndMonth(m1.minusMonths(2).getYear(), m1.minusMonths(2).getMonthValue()).orElseThrow();
        assertEquals("CALCULATED", p1.getStatus());
        assertEquals("PAID", p2.getStatus());
        assertEquals("PAID", p3.getStatus());
        var slips = payslips.findByPeriod(p2.getId());
        assertTrue(slips.size() >= 4, "base demo accounts get a payslip");
        assertTrue(slips.stream().allMatch(s -> s.getNetPay().signum() > 0));

        long periodCount = periods.count(), contractCount = contracts.count(), punches = timekeeping.count();
        payrollSeeder.seed(today);
        em.flush();
        assertEquals(periodCount, periods.count());
        assertEquals(contractCount, contracts.count());
        assertEquals(punches, timekeeping.count());
    }
}
