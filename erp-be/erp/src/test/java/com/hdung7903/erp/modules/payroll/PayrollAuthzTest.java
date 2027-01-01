package com.hdung7903.erp.modules.payroll;

import com.hdung7903.erp.modules.hrm.repository.ContractRepository;
import com.hdung7903.erp.modules.payroll.dto.CreatePayrollPeriodRequest;
import com.hdung7903.erp.modules.payroll.dto.PayrollPeriodDto;
import com.hdung7903.erp.modules.payroll.dto.PayslipDto;
import com.hdung7903.erp.modules.payroll.service.PayrollService;
import com.hdung7903.erp.modules.user.entity.User;
import com.hdung7903.erp.modules.user.repository.RoleRepository;
import com.hdung7903.erp.modules.user.repository.UserRepository;
import com.hdung7903.erp.shared.security.CustomUserDetails;
import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultMatcher;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.context.WebApplicationContext;

import java.time.LocalDate;
import java.time.YearMonth;
import java.util.List;
import java.util.UUID;

import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.request;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Every payroll endpoint through the real security filter chain and method security: anonymous gets
 * 401, an employee without PAYROLL_* gets 403 on HR endpoints, and the self-service payslip endpoints
 * never reveal another employee's or an unreleased payslip (404, no IDOR).
 */
@SpringBootTest
@Transactional
class PayrollAuthzTest {

    static final YearMonth YM = YearMonth.of(2031, 5);
    /** Bodies must be valid: bean validation runs before method security, so "{}" would answer 400, not 403. */
    static final String VALID_SETTINGS = """
            {"standardDaysMode":"WEEKDAYS","fixedStandardDays":22,"requireTimekeeping":true,"unpaidLeaveTypes":["UNPAID"],
             "socialInsuranceRate":0.08,"healthInsuranceRate":0.015,"unemploymentInsuranceRate":0.01,
             "socialInsuranceCap":46800000,"unemploymentInsuranceCap":99200000,"insuranceUnpaidDaysThreshold":14,
             "personalDeduction":11000000,"dependentDeduction":4400000,
             "taxBrackets":[{"upperBound":5000000,"rate":0.05},{"rate":0.1}]}""";

    @Autowired WebApplicationContext wac;
    @Autowired PayrollService service;
    @Autowired UserRepository users;
    @Autowired RoleRepository roles;
    @Autowired ContractRepository contracts;
    @Autowired EntityManager em;

    MockMvc mvc;
    User hr, checker, dev, other, pm;
    UUID periodId, devSlip, otherSlip, adjustmentId;

    @BeforeEach
    void setUp() {
        mvc = MockMvcBuilders.webAppContextSetup(wac).apply(springSecurity()).build();
        PayrollFixtures fx = new PayrollFixtures(users, roles, contracts);
        em.createNativeQuery("DELETE FROM payroll_periods WHERE period_year = 2031").executeUpdate();
        em.createNativeQuery("UPDATE payroll_settings SET require_timekeeping = false").executeUpdate();
        hr = fx.user("HR_MANAGER", "HR Authz");
        checker = fx.user("HR_MANAGER", "HR Checker Authz");
        pm = fx.user("PROJECT_MANAGER", "PM Authz");
        dev = fx.user("DEVELOPER", "Dev Authz");
        other = fx.user("DEVELOPER", "Other Authz");
        fx.contract(dev, LocalDate.of(2030, 1, 1), null, 20_000_000, null);
        fx.contract(other, LocalDate.of(2030, 1, 1), null, 50_000_000, null);
        em.flush();
        PayrollPeriodDto p = service.createPeriod(new CreatePayrollPeriodRequest(YM.getYear(), YM.getMonthValue()), hr);
        periodId = p.getId();
        service.calculate(periodId, hr);
        adjustmentId = service.addAdjustment(periodId, new com.hdung7903.erp.modules.payroll.dto.CreatePayrollAdjustmentRequest(
                other.getId(), "BONUS", java.math.BigDecimal.TEN, "x"), hr).getId();
        // Read ids after the adjustment: recalculation replaces the payslips of a CALCULATED period.
        List<PayslipDto> slips = service.payslipsOfPeriod(periodId);
        devSlip = slips.stream().filter(s -> s.getUserId().equals(dev.getId())).findFirst().orElseThrow().getId();
        otherSlip = slips.stream().filter(s -> s.getUserId().equals(other.getId())).findFirst().orElseThrow().getId();
    }

    private MockHttpServletRequestBuilder call(HttpMethod method, String path, User as) {
        MockHttpServletRequestBuilder b = request(method, "/api/v1/payroll" + path)
                .contentType(MediaType.APPLICATION_JSON).content(bodyFor(method, path));
        return as == null ? b : b.with(user(new CustomUserDetails(as)));
    }

    private String bodyFor(HttpMethod method, String path) {
        if (method == HttpMethod.GET || method == HttpMethod.DELETE) return "";
        if (path.equals("/periods")) return "{\"year\":2031,\"month\":6}";
        if (path.endsWith("/adjustments")) return "{\"userId\":\"" + dev.getId() + "\",\"type\":\"BONUS\",\"amount\":1000,\"reason\":\"r\"}";
        if (path.endsWith("/dependents")) return "{\"dependents\":1}";
        if (path.equals("/settings")) return VALID_SETTINGS;
        return "";
    }

    /** Every HR-only endpoint: [method, path, required permission]. */
    private List<Object[]> hrEndpoints() {
        return List.of(
                new Object[]{HttpMethod.GET, "/settings"},
                new Object[]{HttpMethod.PUT, "/settings"},
                new Object[]{HttpMethod.GET, "/employees"},
                new Object[]{HttpMethod.PUT, "/employees/" + dev.getId() + "/dependents"},
                new Object[]{HttpMethod.GET, "/periods"},
                new Object[]{HttpMethod.POST, "/periods"},
                new Object[]{HttpMethod.GET, "/periods/" + periodId},
                new Object[]{HttpMethod.DELETE, "/periods/" + periodId},
                new Object[]{HttpMethod.POST, "/periods/" + periodId + "/calculate"},
                new Object[]{HttpMethod.POST, "/periods/" + periodId + "/reopen"},
                new Object[]{HttpMethod.POST, "/periods/" + periodId + "/approve"},
                new Object[]{HttpMethod.POST, "/periods/" + periodId + "/pay"},
                new Object[]{HttpMethod.GET, "/periods/" + periodId + "/payslips"},
                new Object[]{HttpMethod.GET, "/periods/" + periodId + "/export.xlsx"},
                new Object[]{HttpMethod.GET, "/periods/" + periodId + "/adjustments"},
                new Object[]{HttpMethod.POST, "/periods/" + periodId + "/adjustments"},
                new Object[]{HttpMethod.DELETE, "/adjustments/" + adjustmentId});
    }

    private void expectAll(User as, ResultMatcher matcher) throws Exception {
        for (Object[] e : hrEndpoints()) {
            mvc.perform(call((HttpMethod) e[0], (String) e[1], as)).andExpect(matcher);
        }
    }

    @Test
    void anonymousIsRejectedEverywhere() throws Exception {
        expectAll(null, status().isUnauthorized());
        mvc.perform(call(HttpMethod.GET, "/me/payslips", null)).andExpect(status().isUnauthorized());
        mvc.perform(call(HttpMethod.GET, "/payslips/" + devSlip, null)).andExpect(status().isUnauthorized());
        mvc.perform(call(HttpMethod.GET, "/payslips/" + devSlip + "/pdf", null)).andExpect(status().isUnauthorized());
    }

    @Test
    void employeesWithoutPayrollPermissionGet403OnHrEndpoints() throws Exception {
        expectAll(dev, status().isForbidden());
        expectAll(pm, status().isForbidden());
    }

    @Test
    void hrCanReadEverything() throws Exception {
        mvc.perform(call(HttpMethod.GET, "/settings", hr)).andExpect(status().isOk())
                .andExpect(jsonPath("$.taxBrackets.length()").value(5));
        mvc.perform(call(HttpMethod.GET, "/periods", hr)).andExpect(status().isOk())
                .andExpect(header().string("Cache-Control", org.hamcrest.Matchers.containsString("no-store")));
        mvc.perform(call(HttpMethod.GET, "/periods/" + periodId + "/payslips", hr)).andExpect(status().isOk());
        mvc.perform(call(HttpMethod.GET, "/periods/" + periodId + "/export.xlsx", hr)).andExpect(status().isOk())
                .andExpect(header().string("Content-Disposition", org.hamcrest.Matchers.containsString("payroll-2031-05.xlsx")));
        mvc.perform(call(HttpMethod.GET, "/payslips/" + otherSlip, hr)).andExpect(status().isOk())
                .andExpect(jsonPath("$.userId").value(other.getId().toString()));
        mvc.perform(call(HttpMethod.GET, "/payslips/" + otherSlip + "/pdf", hr)).andExpect(status().isOk());
        mvc.perform(call(HttpMethod.GET, "/employees", hr)).andExpect(status().isOk());
    }

    @Test
    void hrCanManage() throws Exception {
        mvc.perform(call(HttpMethod.POST, "/periods/" + periodId + "/adjustments", hr)).andExpect(status().isCreated());
        mvc.perform(call(HttpMethod.DELETE, "/adjustments/" + adjustmentId, hr)).andExpect(status().isNoContent());
        mvc.perform(call(HttpMethod.PUT, "/employees/" + dev.getId() + "/dependents", hr)).andExpect(status().isOk());
        mvc.perform(call(HttpMethod.POST, "/periods", hr)).andExpect(status().isCreated());
        mvc.perform(call(HttpMethod.PUT, "/settings", hr)).andExpect(status().isOk())
                .andExpect(jsonPath("$.taxBrackets.length()").value(2));
        mvc.perform(request(HttpMethod.PUT, "/api/v1/payroll/settings").contentType(MediaType.APPLICATION_JSON)
                .content("{}").with(user(new CustomUserDetails(hr)))).andExpect(status().isBadRequest());
        mvc.perform(call(HttpMethod.POST, "/periods/" + periodId + "/approve", checker)).andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("APPROVED"));
        mvc.perform(call(HttpMethod.POST, "/periods/" + periodId + "/calculate", hr)).andExpect(status().isConflict());
        mvc.perform(call(HttpMethod.POST, "/periods/" + periodId + "/pay", hr)).andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("PAID"));
    }

    @Test
    void employeeCannotSeeUnreleasedOrOthersPayslips() throws Exception {
        // CALCULATED: not even the owner may see it yet.
        mvc.perform(call(HttpMethod.GET, "/payslips/" + devSlip, dev)).andExpect(status().isNotFound());
        mvc.perform(call(HttpMethod.GET, "/payslips/" + devSlip + "/pdf", dev)).andExpect(status().isNotFound());
        mvc.perform(call(HttpMethod.GET, "/me/payslips", dev)).andExpect(status().isOk())
                .andExpect(jsonPath("$[?(@.periodId == '" + periodId + "')]").isEmpty());

        service.approve(periodId, checker, false);

        mvc.perform(call(HttpMethod.GET, "/payslips/" + devSlip, dev)).andExpect(status().isOk())
                .andExpect(jsonPath("$.userId").value(dev.getId().toString()))
                .andExpect(header().string("Cache-Control", org.hamcrest.Matchers.containsString("no-store")));
        mvc.perform(call(HttpMethod.GET, "/payslips/" + devSlip + "/pdf", dev)).andExpect(status().isOk())
                .andExpect(header().string("Content-Type", org.hamcrest.Matchers.containsString("application/pdf")));
        mvc.perform(call(HttpMethod.GET, "/me/payslips", dev)).andExpect(status().isOk())
                .andExpect(jsonPath("$[?(@.periodId == '" + periodId + "')].userId").value(dev.getId().toString()));
        // IDOR: another employee's payslip id, a random id, and a PM (no payroll permission).
        mvc.perform(call(HttpMethod.GET, "/payslips/" + otherSlip, dev)).andExpect(status().isNotFound());
        mvc.perform(call(HttpMethod.GET, "/payslips/" + otherSlip + "/pdf", dev)).andExpect(status().isNotFound());
        mvc.perform(call(HttpMethod.GET, "/payslips/" + UUID.randomUUID(), dev)).andExpect(status().isNotFound());
        mvc.perform(call(HttpMethod.GET, "/payslips/" + devSlip, pm)).andExpect(status().isNotFound());
        mvc.perform(call(HttpMethod.GET, "/payslips/not-a-uuid", dev)).andExpect(status().isBadRequest());
    }
}
