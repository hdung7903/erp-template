package com.hdung7903.erp.modules.hrm;

import com.hdung7903.erp.modules.hrm.dto.ContractDto;
import com.hdung7903.erp.modules.hrm.dto.CreateContractRequest;
import com.hdung7903.erp.modules.hrm.entity.Contract;
import com.hdung7903.erp.modules.hrm.entity.ContractAmendment;
import com.hdung7903.erp.modules.hrm.repository.ContractAmendmentRepository;
import com.hdung7903.erp.modules.hrm.repository.ContractRepository;
import com.hdung7903.erp.modules.hrm.service.ContractService;
import com.hdung7903.erp.modules.payroll.service.PayrollCalculator;
import com.hdung7903.erp.modules.user.entity.User;
import com.hdung7903.erp.modules.user.repository.RoleRepository;
import com.hdung7903.erp.modules.user.repository.UserRepository;
import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/**
 * Contract.allowances / ContractAmendment.newAllowances are JSONB columns mapped as JSON text. Real
 * PostgreSQL: the create flow, rows written directly in SQL (pre-existing data) and the payroll parser.
 */
@SpringBootTest
@Transactional
class ContractAllowancesJsonTest {

    static final JsonMapper JSON = JsonMapper.builder().build();

    @Autowired ContractService contractService;
    @Autowired ContractRepository contracts;
    @Autowired ContractAmendmentRepository amendments;
    @Autowired UserRepository users;
    @Autowired RoleRepository roles;
    @Autowired EntityManager em;

    User user;

    @BeforeEach
    void setUp() {
        user = users.save(User.builder().email("allow-" + UUID.randomUUID().toString().substring(0, 8) + "@test.local")
                .fullName("Allowance Tester").passwordHash("x").role(roles.findByName("DEVELOPER").orElseThrow())
                .joinDate(LocalDate.of(2020, 1, 1)).requirePasswordChange(false).build());
    }

    CreateContractRequest request(String allowances) {
        return CreateContractRequest.builder().userId(user.getId())
                .contractCode("HD-J-" + UUID.randomUUID().toString().substring(0, 8)).contractType("PERMANENT")
                .startDate(LocalDate.of(2030, 1, 1)).basicSalary(new BigDecimal("20000000"))
                .allowances(allowances).build();
    }

    static JsonNode tree(String json) {
        return JSON.readTree(json);
    }

    @Test
    void createStoresJsonbAndReadsItBackAsTheSameJson() {
        ContractDto dto = contractService.createContract(request("{\"mealAllowance\": 730000, \"phone\": \"200000\"}"));
        em.flush();
        em.clear();
        String type = (String) em.createNativeQuery("SELECT jsonb_typeof(allowances) FROM contracts WHERE id = :id")
                .setParameter("id", dto.getId()).getSingleResult();
        assertThat(type).isEqualTo("object"); // not a JSON string holding escaped text
        Contract reloaded = contracts.findById(dto.getId()).orElseThrow();
        assertThat(tree(reloaded.getAllowances())).isEqualTo(tree("{\"mealAllowance\": 730000, \"phone\": \"200000\"}"));
        assertThat(tree(contractService.getContractsByUserId(user.getId()).get(0).getAllowances()).get("mealAllowance").asLong())
                .isEqualTo(730000L);
    }

    @Test
    void createWithoutAllowancesStoresSqlNull() {
        ContractDto dto = contractService.createContract(request(null));
        em.flush();
        em.clear();
        Object raw = em.createNativeQuery("SELECT allowances FROM contracts WHERE id = :id")
                .setParameter("id", dto.getId()).getSingleResult();
        assertThat(raw).isNull();
        assertThat(contracts.findById(dto.getId()).orElseThrow().getAllowances()).isNull();
    }

    /** Rows written before the mapping change (directly as jsonb) read as raw JSON and feed payroll. */
    @Test
    void preExistingJsonbRowsOfEveryShapeAreReadable() {
        List<String> shapes = List.of("{\"meal\": 730000, \"phone\": \"200000\"}",
                "[{\"name\": \"meal\", \"amount\": 730000}]", "500000", "\"300000\"");
        List<UUID> ids = new ArrayList<>();
        for (String shape : shapes) {
            UUID id = UUID.randomUUID();
            em.createNativeQuery("""
                    INSERT INTO contracts (id, user_id, contract_code, contract_type, start_date, basic_salary,
                                           allowances, salary_effective_date, status)
                    VALUES (:id, :u, :code, 'PERMANENT', DATE '2030-01-01', 20000000, CAST(:a AS jsonb), DATE '2030-01-01', 'ACTIVE')""")
                    .setParameter("id", id).setParameter("u", user.getId())
                    .setParameter("code", "HD-OLD-" + id.toString().substring(0, 8)).setParameter("a", shape)
                    .executeUpdate();
            ids.add(id);
        }
        em.clear();
        long[] expectedTotals = {930000, 730000, 500000, 300000};
        for (int i = 0; i < ids.size(); i++) {
            String read = contracts.findById(ids.get(i)).orElseThrow().getAllowances();
            assertThat(tree(read)).as(shapes.get(i)).isEqualTo(tree(shapes.get(i)));
            List<String> warnings = new ArrayList<>();
            BigDecimal total = PayrollCalculator.parseAllowances(read, warnings).stream()
                    .map(PayrollCalculator.Line::amount).reduce(BigDecimal.ZERO, BigDecimal::add);
            assertThat(total).as(shapes.get(i)).isEqualByComparingTo(BigDecimal.valueOf(expectedTotals[i]));
            assertThat(warnings).isEmpty();
        }
    }

    @Test
    void amendmentAllowancesRoundTrip() {
        Contract c = contracts.findById(contractService.createContract(request(null)).getId()).orElseThrow();
        ContractAmendment a = amendments.save(ContractAmendment.builder().contract(c).amendmentDate(LocalDate.of(2030, 6, 1))
                .effectiveDate(LocalDate.of(2030, 6, 1)).newBasicSalary(new BigDecimal("25000000"))
                .newAllowances("{\"meal\": 800000}").build());
        em.flush();
        em.clear();
        assertThat(tree(amendments.findById(a.getId()).orElseThrow().getNewAllowances())).isEqualTo(tree("{\"meal\": 800000}"));
    }

    /** Text that is not JSON is a client error (400), not a database failure surfacing as a 500. */
    @Test
    void invalidJsonIsRejectedAsABadRequest() {
        assertThatThrownBy(() -> {
            contractService.createContract(request("meal=730000"));
            em.flush();
        }).isInstanceOf(IllegalArgumentException.class);
        assertThat(contractService.createContract(request("   ")).getAllowances()).isNull();
    }
}
