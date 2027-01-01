package com.hdung7903.erp.modules.payroll;

import com.hdung7903.erp.modules.hrm.entity.Contract;
import com.hdung7903.erp.modules.hrm.repository.ContractRepository;
import com.hdung7903.erp.modules.user.entity.User;
import com.hdung7903.erp.modules.user.repository.RoleRepository;
import com.hdung7903.erp.modules.user.repository.UserRepository;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.UUID;

/** Test data for payroll integration tests; everything is rolled back with the test transaction. */
record PayrollFixtures(UserRepository users, RoleRepository roles, ContractRepository contracts) {

    User user(String role, String name) {
        String tag = UUID.randomUUID().toString().substring(0, 8);
        return users.save(User.builder().email("payroll-" + tag + "@test.local").fullName(name)
                .passwordHash("x").role(roles.findByName(role).orElseThrow())
                .joinDate(LocalDate.of(2020, 1, 1)).requirePasswordChange(false).build());
    }

    Contract contract(User u, LocalDate start, LocalDate end, long salary, String allowances) {
        return contracts.save(Contract.builder().user(u)
                .contractCode("HD-T-" + UUID.randomUUID().toString().substring(0, 8))
                .contractType("PERMANENT").startDate(start).endDate(end).basicSalary(BigDecimal.valueOf(salary))
                .allowances(allowances).salaryEffectiveDate(start).status("ACTIVE").build());
    }
}
