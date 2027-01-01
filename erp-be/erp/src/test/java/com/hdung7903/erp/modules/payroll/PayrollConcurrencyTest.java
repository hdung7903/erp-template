package com.hdung7903.erp.modules.payroll;

import com.hdung7903.erp.modules.hrm.repository.ContractRepository;
import com.hdung7903.erp.modules.payroll.dto.CreatePayrollAdjustmentRequest;
import com.hdung7903.erp.modules.payroll.dto.CreatePayrollPeriodRequest;
import com.hdung7903.erp.modules.payroll.dto.PayrollAdjustmentDto;
import com.hdung7903.erp.modules.payroll.dto.PayrollPeriodDto;
import com.hdung7903.erp.modules.payroll.repository.PayrollAdjustmentRepository;
import com.hdung7903.erp.modules.payroll.service.PayrollService;
import com.hdung7903.erp.modules.user.entity.User;
import com.hdung7903.erp.modules.user.repository.RoleRepository;
import com.hdung7903.erp.modules.user.repository.UserRepository;
import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.TransactionDefinition;
import org.springframework.transaction.support.TransactionTemplate;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.UUID;
import java.util.concurrent.*;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/**
 * Committed transactions (no test-level rollback) so that interleavings between two real transactions can
 * be reproduced. Uses year 2032, which no other test or seeder touches, and cleans up after itself.
 */
@SpringBootTest
class PayrollConcurrencyTest {

    static final int YEAR = 2032;

    @Autowired PayrollService service;
    @Autowired PayrollAdjustmentRepository adjustments;
    @Autowired UserRepository users;
    @Autowired RoleRepository roles;
    @Autowired ContractRepository contracts;
    @Autowired EntityManager em;
    @Autowired PlatformTransactionManager txm;

    TransactionTemplate tx;
    TransactionTemplate newTx;
    User hr, checker, alice;

    @BeforeEach
    void setUp() {
        tx = new TransactionTemplate(txm);
        newTx = new TransactionTemplate(txm);
        newTx.setPropagationBehavior(TransactionDefinition.PROPAGATION_REQUIRES_NEW);
        tx.executeWithoutResult(s -> {
            em.createNativeQuery("DELETE FROM payroll_periods WHERE period_year = " + YEAR).executeUpdate();
            em.createNativeQuery("UPDATE payroll_settings SET require_timekeeping = false").executeUpdate();
            PayrollFixtures fx = new PayrollFixtures(users, roles, contracts);
            hr = fx.user("HR_MANAGER", "HR Concurrency");
            checker = fx.user("HR_MANAGER", "HR Checker Concurrency");
            alice = fx.user("DEVELOPER", "Alice Concurrency");
            fx.contract(alice, LocalDate.of(2030, 1, 1), null, 30_000_000, null);
        });
    }

    @AfterEach
    void tearDown() {
        tx.executeWithoutResult(s -> {
            em.createNativeQuery("DELETE FROM payroll_periods WHERE period_year = " + YEAR).executeUpdate();
            em.createNativeQuery("UPDATE payroll_settings SET require_timekeeping = true").executeUpdate();
            em.createNativeQuery("DELETE FROM contracts WHERE user_id = :u").setParameter("u", alice.getId()).executeUpdate();
        });
    }

    PayrollPeriodDto calculatedPeriod(int month) {
        PayrollPeriodDto p = service.createPeriod(new CreatePayrollPeriodRequest(YEAR, month), hr);
        return service.calculate(p.getId(), hr);
    }

    /**
     * deleteAdjustment read the period (through the adjustment) before locking it. If the period was
     * approved in between, the lock returned the stale CALCULATED instance from the persistence context:
     * the adjustment of an APPROVED period was deleted, its payslips recalculated and the period written
     * back as CALCULATED.
     */
    @Test
    void deleteAdjustmentRacingApproveCannotTouchTheApprovedPeriod() {
        PayrollPeriodDto p = calculatedPeriod(1);
        PayrollAdjustmentDto adj = service.addAdjustment(p.getId(),
                new CreatePayrollAdjustmentRequest(alice.getId(), "BONUS", new BigDecimal("1000000"), "Thưởng"), hr);

        assertThatThrownBy(() -> tx.executeWithoutResult(s -> {
            // The first read of the request, before the period lock, sees CALCULATED...
            adjustments.findWithPeriod(adj.getId()).orElseThrow();
            // ...another HR user approves and commits...
            newTx.executeWithoutResult(s2 -> service.approve(p.getId(), checker, false));
            // ...then the delete proceeds.
            service.deleteAdjustment(adj.getId(), hr);
        })).isInstanceOf(IllegalStateException.class);

        PayrollPeriodDto after = service.getPeriod(p.getId());
        assertThat(after.getStatus()).isEqualTo("APPROVED");
        assertThat(after.getApprovedBy()).isEqualTo(checker.getEmail());
        assertThat(service.adjustments(p.getId())).hasSize(1);
    }

    /** Two concurrent calculate calls serialise on the period row lock: one set of payslips, no error. */
    @Test
    void concurrentCalculateProducesOnePayslipPerEmployee() throws Exception {
        PayrollPeriodDto p = service.createPeriod(new CreatePayrollPeriodRequest(YEAR, 2), hr);
        ExecutorService pool = Executors.newFixedThreadPool(2);
        try {
            CountDownLatch start = new CountDownLatch(1);
            Callable<PayrollPeriodDto> calc = () -> {
                start.await();
                return service.calculate(p.getId(), hr);
            };
            Future<PayrollPeriodDto> a = pool.submit(calc);
            Future<PayrollPeriodDto> b = pool.submit(calc);
            start.countDown();
            assertThat(a.get(60, TimeUnit.SECONDS).getStatus()).isEqualTo("CALCULATED");
            assertThat(b.get(60, TimeUnit.SECONDS).getStatus()).isEqualTo("CALCULATED");
        } finally {
            pool.shutdownNow();
        }
        UUID aliceId = alice.getId();
        assertThat(service.payslipsOfPeriod(p.getId()).stream().filter(s -> s.getUserId().equals(aliceId))).hasSize(1);
    }
}
